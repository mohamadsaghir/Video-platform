const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const prisma = require('../lib/prisma-db');

// POST /api/track — record a page view
router.post('/', async (req, res) => {
    try {
        const { path } = req.body;
        if (!path || typeof path !== 'string') {
            return res.status(400).json({ success: false });
        }

        // Hash the IP for privacy
        const rawIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
        const ipHash = crypto.createHash('sha256').update(rawIp).digest('hex').slice(0, 16);

        const userAgent = (req.headers['user-agent'] || '').slice(0, 255);

        await prisma.pageView.create({
            data: {
                path: path.slice(0, 500),
                ipHash,
                userAgent
            }
        });

        return res.json({ success: true });
    } catch (error) {
        console.error('TRACK_ERROR:', error);
        return res.status(500).json({ success: false });
    }
});

module.exports = router;
