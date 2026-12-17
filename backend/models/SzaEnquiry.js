const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    company: { type: String, trim: true, maxlength: 160 },
    createdAt: { type: Date, default: Date.now, immutable: true },
}, { collection: 'sza_enquiries', strict: 'throw', versionKey: false,
    autoCreate: false, bufferCommands: false });

module.exports = mongoose.model('SzaEnquiry', schema);
