const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const Contact = require('../models/Contact');
const { logAdminAction } = require('../utils/adminLogger');
const { hasAdminSecret, issueAdminToken, createAdminVerifier } = require('../utils/adminAuth');
const { createAdminSzaList } = require('./adminSzaEnquiries');

// Rate limiter for login attempts - max 5 attempts per 15 minutes
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
        success: false,
        msg: 'Too many login attempts. Please try again after 15 minutes.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Skip successful requests from counting
    skipSuccessfulRequests: true
});

const verifyAdminToken = createAdminVerifier();
router.get('/sza-enquiries', verifyAdminToken, createAdminSzaList());

// @route   POST api/admin/login
// @desc    Admin login with password
// @access  Public (with rate limiting)
router.post('/login', loginLimiter, async (req, res) => {
    const { password } = req.body;

    // Input validation
    if (!password || typeof password !== 'string') {
        logAdminAction('LOGIN_FAILED_INVALID_INPUT', {
            ip: req.ip,
            reason: 'Missing or invalid password'
        });
        return res.status(400).json({
            success: false,
            msg: 'Invalid credentials.'
        });
    }

    // Sanitize input - prevent injection
    if (password.length > 100) {
        logAdminAction('LOGIN_FAILED_SUSPICIOUS_INPUT', {
            ip: req.ip,
            passwordLength: password.length
        });
        return res.status(400).json({
            success: false,
            msg: 'Invalid credentials.'
        });
    }

    try {
        // Get hashed password from environment
        const hashedPassword = process.env.ADMIN_PASSWORD_HASH;

        if (!hashedPassword || !hasAdminSecret()) {
            console.error('Admin authentication is not configured.');
            logAdminAction('LOGIN_FAILED_CONFIG_ERROR', {
                ip: req.ip,
                reason: 'Missing admin configuration'
            });
            return res.status(500).json({
                success: false,
                msg: 'Server configuration error. Please contact administrator if you are the site owner.'
            });
        }

        // Compare password with hash
        const isMatch = await bcrypt.compare(password, hashedPassword);

        if (!isMatch) {
            logAdminAction('LOGIN_FAILED_WRONG_PASSWORD', {
                ip: req.ip,
                timestamp: new Date().toISOString()
            });
            return res.status(401).json({
                success: false,
                msg: 'Invalid credentials.'
            });
        }

        const token = issueAdminToken();
        logAdminAction('LOGIN_SUCCESS', { ip: req.ip });
        res.json({ success: true, token, expiresIn: '2h', msg: 'Authentication successful' });
    } catch (err) {
        console.error('❌ Login error:', err);
        logAdminAction('LOGIN_ERROR', {
            ip: req.ip,
            error: process.env.NODE_ENV === 'production' ? 'Internal error' : err.message
        });
        res.status(500).json({
            success: false,
            msg: 'An error occurred. Please try again later.'
        });
    }
});

// @route   GET api/admin/contacts
// @desc    Get all contact submissions (protected)
// @access  Private (Admin only)
router.get('/contacts', verifyAdminToken, async (req, res) => {
    try {
        const contacts = await Contact.find().sort({ createdAt: -1 });

        logAdminAction('DATA_ACCESS_CONTACTS', {
            ip: req.ip,
            count: contacts.length,
            timestamp: new Date().toISOString()
        });

        res.json({
            success: true,
            count: contacts.length,
            data: contacts
        });
    } catch (err) {
        console.error('❌ Error fetching contacts:', err);
        logAdminAction('DATA_ACCESS_ERROR', {
            ip: req.ip,
            error: process.env.NODE_ENV === 'production' ? 'Database error' : err.message
        });
        res.status(500).json({
            success: false,
            msg: 'Unable to retrieve data. Please try again.'
        });
    }
});

// @route   GET api/admin/verify
// @desc    Verify admin token
// @access  Private (Admin only)
router.get('/verify', verifyAdminToken, (req, res) => {
    res.json({
        success: true,
        msg: 'Token is valid',
        expiresIn: '2h'
    });
});

// @route   GET api/admin/logs
// @desc    Get recent audit logs (last 100 entries)
// @access  Private (Admin only)
router.get('/logs', verifyAdminToken, async (req, res) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const logFilePath = path.join(__dirname, '../logs/admin-audit.log');

        if (!fs.existsSync(logFilePath)) {
            return res.json({
                success: true,
                logs: [],
                msg: 'No logs available yet'
            });
        }

        const logContent = fs.readFileSync(logFilePath, 'utf-8');
        const logLines = logContent.trim().split('\n').filter(line => line);
        const logs = logLines.slice(-100).map(line => JSON.parse(line)).reverse();

        logAdminAction('LOGS_ACCESSED', {
            ip: req.ip,
            count: logs.length
        });

        res.json({
            success: true,
            logs,
            count: logs.length
        });
    } catch (err) {
        console.error('❌ Error reading logs:', err);
        res.status(500).json({
            success: false,
            msg: 'Unable to retrieve logs.'
        });
    }
});

module.exports = router;
