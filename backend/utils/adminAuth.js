const jwt = require('jsonwebtoken');

const claims = {
    issuer: 'thebreakpoint',
    audience: 'thebreakpoint-admin',
    subject: 'thebreakpoint-admin',
};
const ADMIN_KEYS = /^[a-zA-Z0-9+/=_-]{32,}$/;

function hasAdminSecret(env = process.env) {
    return typeof env.ADMIN_JWT_SECRET === 'string' &&
        ADMIN_KEYS.test(env.ADMIN_JWT_SECRET) &&
        env.ADMIN_JWT_SECRET !== (env.JWT_SECRET || 'secret');
}

function issueAdminToken(env = process.env) {
    if (!hasAdminSecret(env)) throw new Error('Admin authentication is not configured');
    return jwt.sign({ role: 'admin' }, env.ADMIN_JWT_SECRET, {
        ...claims, algorithm: 'HS256', expiresIn: '2h',
    });
}

function createAdminVerifier(env = process.env) {
    return (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        const token = req.get('x-auth-token');
        if (token && token.length <= 4096 && hasAdminSecret(env)) {
            try {
                const decoded = jwt.verify(token, env.ADMIN_JWT_SECRET, {
                    ...claims, algorithms: ['HS256'], maxAge: '2h',
                });
                if (decoded.role === 'admin' && Number.isInteger(decoded.exp)) return next();
            } catch { /* Return the same response for all invalid sessions. */ }
        }
        return res.status(401).json({ success: false, msg: 'Admin authentication required.' });
    };
}

module.exports = { hasAdminSecret, issueAdminToken, createAdminVerifier };
