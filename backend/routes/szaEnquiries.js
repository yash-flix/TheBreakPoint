const express = require('express');
const { rateLimit } = require('express-rate-limit');
const SzaEnquiry = require('../models/SzaEnquiry');
const { hasAdminSecret } = require('../utils/adminAuth');

const bareEmail = value => typeof value === 'string' && value.length <= 254 &&
    /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value) &&
    !/\s/.test(value);
const fields = new Set(['name', 'email', 'message', 'company', 'website']);
const line = (value, max) => typeof value === 'string' && value.trim().length > 0 &&
    value.length <= max && !/[\x00-\x1f\x7f]/.test(value);

function allowedOrigins(env) {
    const allowed = new Set();
    for (const part of (env.SZA_ALLOWED_ORIGINS || '').split(',')) {
        const value = part.trim();
        try {
            const url = new URL(value);
            const local = env.NODE_ENV !== 'production' && url.protocol === 'http:' &&
                ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
            if (url.origin === value && (url.protocol === 'https:' || local)) allowed.add(value);
        } catch { /* Not an origin. */ }
    }
    return allowed;
}

function createSzaEnquiries({ env = process.env, save = record => SzaEnquiry.create(record) } = {}) {
    const router = express.Router();
    const origins = allowedOrigins(env);
    const enabled = env.SZA_ENQUIRIES_ENABLED === 'true' && origins.size > 0 &&
        (env.NODE_ENV !== 'production' || (!!env.MONGO_URI?.trim() &&
            hasAdminSecret(env) && !!env.ADMIN_PASSWORD_HASH?.trim()));
    const limited = (windowMs, limit, extra = {}) => rateLimit({
        windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
        message: { ok: false }, ...extra,
    });
    const perIp = limited(15 * 60 * 1000, 5);
    const perProcess = limited(60 * 60 * 1000, 60, { keyGenerator: () => 'all' });
    router.use((req, res, next) => {
        res.set('Cache-Control', 'no-store');
        res.vary('Origin');
        if (!['POST', 'OPTIONS'].includes(req.method)) {
            return res.set('Allow', 'POST, OPTIONS').status(405).json({ ok: false });
        }
        if (!enabled) return res.status(503).json({ ok: false });
        const origin = req.get('Origin');
        if (!origins.has(origin)) return res.status(403).json({ ok: false });
        res.set('Access-Control-Allow-Origin', origin);
        if (req.method === 'OPTIONS') return res.set({
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
        }).status(204).end();
        next();
    });
    router.post('/', perIp, (req, res, next) => req.is('application/json')
        ? next() : res.status(415).json({ ok: false }),
    express.json({ limit: '16kb', inflate: false }), (req, res, next) => {
        const b = req.body;
        if (!b || typeof b !== 'object' || Array.isArray(b) ||
            Object.keys(b).some(k => !fields.has(k)) ||
            !line(b.name, 100) || !bareEmail(b.email) ||
            (b.company !== undefined && b.company !== '' && !line(b.company, 160)) ||
            (b.website !== undefined && b.website !== '') ||
            typeof b.message !== 'string' || !b.message.trim() || b.message.length > 3000 ||
            /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(b.message)) {
            return res.status(400).json({ ok: false });
        }
        next();
    }, perProcess, async (req, res) => {
        const { name, email, company, message } = req.body;
        try {
            const record = { name: name.trim(), email, message: message.trim(),
                ...(company?.trim() ? { company: company.trim() } : {}) };
            const saved = await save(record);
            if (!saved?._id) return res.status(503).json({ ok: false });
            return res.status(201).json({ ok: true });
        } catch { return res.status(503).json({ ok: false }); }
    });
    router.use((req, res) => res.status(404).json({ ok: false }));
    // Do not pass body-parser exceptions (which may carry raw text) to the global logger.
    router.use((err, req, res, next) => {
        const status = [400, 413, 415].includes(err.status) ? err.status : 500;
        res.status(status).json({ ok: false });
    });
    return router;
}
module.exports = { createSzaEnquiries };
