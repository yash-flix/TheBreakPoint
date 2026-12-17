const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createSzaEnquiries } = require('../routes/szaEnquiries');
const { createAdminSzaList } = require('../routes/adminSzaEnquiries');
const { issueAdminToken, createAdminVerifier } = require('../utils/adminAuth');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');

const origin = 'https://ui.example.test';
const config = { NODE_ENV: 'production', SZA_ENQUIRIES_ENABLED: 'true',
    SZA_ALLOWED_ORIGINS: origin, MONGO_URI: 'mongodb://db.example.test/no-connect',
    ADMIN_PASSWORD_HASH: 'test-placeholder', ADMIN_JWT_SECRET: randomBytes(32).toString('hex') };
const data = { name: 'Example Visitor', email: 'visitor@example.test', message: 'Please contact me.' };
async function fixture(t, overrides = {}, deliver) {
    const sent = [];
    const app = express();
    app.use('/api/sza-enquiries', createSzaEnquiries({ env: { ...config, ...overrides },
        save: record => { sent.push(record); return deliver ? deliver() : { _id: 'fake-id' }; } }));
    const server = await new Promise((resolve, reject) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s)); s.once('error', reject);
    });
    t.after(() => new Promise(resolve => server.close(resolve)));
    return { sent, request: (body = data, extra = {}) => fetch(
        'http://127.0.0.1:' + server.address().port + '/api/sza-enquiries', {
            method: 'POST', body: JSON.stringify(body),
            headers: { Origin: origin, 'Content-Type': 'application/json' }, ...extra }) };
}

test('POST stores only opted-in form details and confirms after persistence', async t => {
    const f = await fixture(t);
    const res = await f.request({ ...data, company: 'Example Corp', website: '' });
    assert.equal(res.status, 201); assert.deepEqual(await res.json(), { ok: true });
    assert.equal(res.headers.get('access-control-allow-origin'), origin);
    assert.deepEqual(f.sent, [{ ...data, company: 'Example Corp' }]);
});
for (const key of Object.keys(config).filter(k => k !== 'NODE_ENV')) {
    test('missing ' + key + ' fails closed', async t => {
        const f = await fixture(t, { [key]: '' });
        assert.equal((await f.request()).status, 503); assert.equal(f.sent.length, 0);
    });
}
test('preflight is allowed, GET has no read interface, missing or unknown origins blocked', async t => {
    const f = await fixture(t);
    for (const [method, o, code] of [['OPTIONS', origin, 204], ['GET', origin, 405],
        ['POST', '', 403], ['POST', 'https://other.example.test', 403]]) {
        assert.equal((await f.request(data, { method, headers: { Origin: o }, body: undefined })).status, code);
    }
    assert.equal(f.sent.length, 0);
});
for (const [label, body, extra, status] of [
    ['invalid email', { ...data, email: 'wrong' }, {}, 400],
    ['unsolicited header', { ...data, to: 'another@example.test' }, {}, 400],
    ['honeypot', { ...data, website: 'filled' }, {}, 400],
    ['transcript', { ...data, transcript: [] }, {}, 400],
    ['empty message', { ...data, message: '  ' }, {}, 400],
    ['oversized field', { ...data, message: 'a'.repeat(3001) }, {}, 400],
    ['oversized JSON body', { ...data, message: 'a'.repeat(17000) }, {}, 413],
    ['invalid JSON', data, { body: '{' }, 400],
    ['unsupported media type', data, { headers: { Origin: origin, 'Content-Type': 'text/plain' } }, 415],
]) test(label + ' is rejected without storage', async t => {
    const f = await fixture(t); assert.equal((await f.request(body, extra)).status, status);
    assert.equal(f.sent.length, 0);
});
for (const [name, fn] of [['missing saved document', () => ({})],
    ['database exception', () => { throw Error('synthetic failure'); }]]) {
    test(name + ' never reports success', async t => {
        const f = await fixture(t, {}, fn); const res = await f.request();
        assert.equal(res.status, 503); assert.deepEqual(await res.json(), { ok: false });
    });
}
test('per-IP budget caps writes', async t => {
    const f = await fixture(t);
    for (let i = 0; i < 5; i++) assert.equal((await f.request()).status, 201);
    assert.equal((await f.request()).status, 429); assert.equal(f.sent.length, 5);
});

test('admin list permits authorized sessions only and uses a bounded projected page', async t => {
    const app = express();
    const rowId = n => n.toString(16).padStart(24, '0');
    const calls = [];
    const rows = Array.from({ length: 26 }, (_, index) => ({
        _id: rowId(50 - index), ...data, company: 'Example',
        createdAt: '2026-12-17T00:00:00.000Z', transcript: 'ignored test metadata',
    }));
    const env = { ...config, JWT_SECRET: randomBytes(32).toString('hex') };
    app.get('/api/admin/sza-enquiries', createAdminVerifier(env), createAdminSzaList({
        list: async (cursor, limit) => {
            calls.push({ cursor, limit });
            return rows.filter(row => !cursor || row._id < cursor).slice(0, limit);
        },
    }));
    const server = await new Promise((resolve, reject) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s)); s.once('error', reject);
    });
    t.after(() => new Promise(resolve => server.close(resolve)));
    const request = (token, qs = '') => fetch(
        'http://127.0.0.1:' + server.address().port + '/api/admin/sza-enquiries' + qs,
        { headers: token ? { 'x-auth-token': token } : {} });
    assert.equal((await request()).status, 401);
    const normalUserToken = jwt.sign({ user: { id: 'normal-user' } }, env.JWT_SECRET, { expiresIn: 3600 });
    assert.equal((await request(normalUserToken)).status, 401);
    assert.deepEqual(calls, []);
    const admin = issueAdminToken(env);
    assert.equal((await request(admin, '?cursor=invalid')).status, 400);
    const res = await request(admin);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const page = await res.json();
    assert.equal(page.ok, true); assert.equal(page.enquiries.length, 25);
    assert.deepEqual(Object.keys(page.enquiries[0]).sort(),
        ['_id', 'company', 'createdAt', 'email', 'message', 'name']);
    assert.equal(page.nextCursor, rowId(26));
    const next = await (await request(admin, '?cursor=' + page.nextCursor)).json();
    assert.equal(next.enquiries.length, 1); assert.equal(next.nextCursor, undefined);
    assert.deepEqual(calls, [{ cursor: undefined, limit: 26 }, { cursor: rowId(26), limit: 26 }]);
});
