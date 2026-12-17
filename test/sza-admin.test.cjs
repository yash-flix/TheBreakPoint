const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/components/SzaAdminInbox.tsx'), 'utf8');
const parsed = ts.transpileModule(source, {compilerOptions: {jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
function mount(props, fetch) {
  let storage = [], index = 0, previousDeps, cleanup;
  const react = {
    useState: initial => {
      const key = index++;
      if (!(key in storage)) storage[key] = initial;
      return [storage[key], value => { storage[key] = value; }];
    },
    useEffect: (effect, deps) => {
      if (previousDeps && deps.every((value, i) => value === previousDeps[i])) return;
      cleanup?.();
      previousDeps = deps;
      cleanup = effect();
    },
  };
  const fixture = {
    exports: {}, fetch, AbortController, AbortSignal, encodeURIComponent,
    require: specifier => specifier === 'react' ? react : require(specifier),
  };
  vm.runInNewContext(parsed, fixture);
  return () => { index = 0; return fixture.exports.default(props); };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const walk = x => !x || typeof x !== 'object' ? [] : Array.isArray(x) ? x.flatMap(walk) : [x, ...walk(x.props?.children)];
test('no request without a verified admin token or configured API', async () => {
  let calls = 0;
  const fetch = () => { calls++; throw Error('Unexpected request'); };
  const noToken = mount({apiUrl: '/mock/api', token: ''}, fetch);
  const noApi = mount({apiUrl: '', token: 'fake-admin'}, fetch);
  assert.equal(noToken(), null);
  assert.match(JSON.stringify(noApi()), /not configured/);
  assert.equal(calls, 0);
});
test('inbox reads only authenticated pages and renders synthetic reviewer fields', async () => {
  const calls = [];
  const render = mount({apiUrl: '/mock/api', token: 'fake-admin-only'}, async (url, options) => {
    calls.push({url, options});
    return {
      ok: true,
      json: async () => calls.length === 1 ? {
        ok: true, nextCursor: 'next+token', enquiries: [
          {_id: '1', name: 'Preview Tester', email: 'preview@example.com', message: 'Synthetic record only.', createdAt: '2026-12-18T00:00:00Z'},
        ],
      } : {ok: true, enquiries: []},
    };
  });
  assert.match(JSON.stringify(render()), /Loading enquiries/);
  await flush();
  const page = render();
  assert.match(JSON.stringify(page), /Synthetic record only/);
  assert.equal(calls[0].url, '/mock/api/admin/sza-enquiries');
  assert.equal(calls[0].options.headers['x-auth-token'], 'fake-admin-only');
  assert.equal(calls[0].options.cache, 'no-store');
  assert.equal(calls[0].options.redirect, 'error');
  walk(page).find(x => x.type === 'button' && x.props.children === 'Older enquiries').props.onClick();
  render();
  await flush();
  assert.match(JSON.stringify(render()), /No Sza enquiries yet/);
  assert.equal(calls[1].url, '/mock/api/admin/sza-enquiries?cursor=next%2Btoken');
});
test('403 expires the session without reading any record payload', async () => {
  let expired = false, bodyRead = false;
  const render = mount({apiUrl:'/mock/api',token:'expired-only',onSessionExpired: () => { expired = true; }}, async () => ({
    ok: false, status: 403, json: async () => { bodyRead = true; },
  }));
  render();
  await flush();
  assert.equal(expired, true);
  assert.equal(bodyRead, false);
});
