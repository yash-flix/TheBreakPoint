const SzaEnquiry = require('../models/SzaEnquiry');

const pageSize = 25;
const fields = '_id name email message company createdAt';
const validCursor = value => typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);

async function readPage(cursor, limit) {
    return SzaEnquiry.find(cursor ? { _id: { $lt: cursor } } : {})
        .sort({ _id: -1 })
        .select(fields)
        .limit(limit)
        .maxTimeMS(3000)
        .lean()
        .exec();
}

function createAdminSzaList({ list = readPage } = {}) {
    return async (req, res) => {
        res.set('Cache-Control', 'no-store');
        const { cursor } = req.query;
        if (cursor !== undefined && !validCursor(cursor)) return res.status(400).json({ ok: false });
        try {
            const rows = await list(cursor, pageSize + 1);
            const enquiries = rows.slice(0, pageSize).map(row => ({
                _id: String(row._id), name: row.name, email: row.email, message: row.message,
                ...(row.company ? { company: row.company } : {}), createdAt: row.createdAt,
            }));
            return res.json({
                ok: true, enquiries,
                ...(rows.length > pageSize && { nextCursor: enquiries.at(-1)._id }),
            });
        } catch { return res.status(503).json({ ok: false }); }
    };
}

module.exports = { createAdminSzaList };
