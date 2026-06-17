const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma-db');

// GET /api/health
router.get('/', async (req, res) => {
    try {
        // Simple query to check DB connectivity
        await prisma.$queryRaw`SELECT 1`;
        
        return res.json({
            status: 'ok',
            database: 'connected',
            timestamp: new Date().toISOString(),
            env: process.env.NODE_ENV
        });
    } catch (error) {
        console.error('HEALTH_CHECK_ERROR:', error);
        return res.status(500).json({
            status: 'error',
            database: 'disconnected',
            error: error.message
        });
    }
});

module.exports = router;
