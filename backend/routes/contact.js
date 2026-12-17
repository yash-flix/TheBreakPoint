const express = require('express');
const router = express.Router();
const { Resend } = require('resend');
const Contact = require('../models/Contact');

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_FROM = process.env.RESEND_FROM || 'TheBreakPoint <onboarding@resend.dev>';
const NOTIFY_TO = (process.env.CONTACT_NOTIFY_TO || '')
    .split(',')
    .map((addr) => addr.trim())
    .filter(Boolean);

if (!resend) {
    console.warn('⚠️  RESEND_API_KEY not set — contact form email notifications are disabled');
}

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

// Email the team about a new submission. Never throws — the submission is
// already saved, so a mail failure should only be logged.
const sendContactNotification = async (saved) => {
    if (!resend || NOTIFY_TO.length === 0) return;

    const rows = [
        ['Name', saved.name],
        ['Email', saved.email],
        ['Phone', saved.contact],
        ['Subject', saved.subject],
        ['Message', saved.message || '(none)'],
        ['Received', new Date(saved.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
    ];

    const html = `
        <h2 style="font-family:sans-serif;margin:0 0 16px">New contact form submission</h2>
        <table cellpadding="8" style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
            ${rows
                .map(
                    ([label, value]) => `
                <tr>
                    <td style="font-weight:600;vertical-align:top;border-bottom:1px solid #eee">${label}</td>
                    <td style="white-space:pre-wrap;border-bottom:1px solid #eee">${escapeHtml(value)}</td>
                </tr>`
                )
                .join('')}
        </table>`;
    const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');

    try {
        const { data, error } = await resend.emails.send({
            from: NOTIFY_FROM,
            to: NOTIFY_TO,
            replyTo: saved.email,
            subject: `New contact: ${saved.subject} — ${saved.name}`,
            html,
            text,
        });
        if (error) {
            console.error('Contact notification was rejected.');
        } else {
            console.log('📧 Contact notification sent:', data?.id);
        }
    } catch (err) {
        console.error('Contact notification failed.');
    }
};

// @route   POST api/contact
// @desc    Submit contact form
// @access  Public
router.post('/', async (req, res) => {
    const { name, email, contact, subject, message } = req.body;

    // Simple validation
    if (!name || !email || !contact || !subject) {
        return res.status(400).json({ msg: 'Please enter all fields' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ msg: 'Please enter a valid email address' });
    }

    try {
        // Ensure message field is always included, even if empty
        const contactData = {
            name,
            email,
            contact,
            subject,
        };
        
        // Always include message field (empty string if not provided)
        if (message !== undefined && message !== null) {
            contactData.message = message;
        } else {
            contactData.message = '';
        }
        
        const newContact = new Contact(contactData);

        const savedContact = await newContact.save();
        await sendContactNotification(savedContact);

        res.status(201).json({ 
            success: true,
            msg: 'Contact form submitted successfully',
            data: savedContact 
        });
    } catch (err) {
        console.error('Contact save failed.');
        res.status(500).json({ 
            success: false,
            msg: 'Server Error'
        });
    }
});

module.exports = router;
