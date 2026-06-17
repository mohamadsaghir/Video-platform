const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma-db');
const { authenticateUser } = require('../lib/middleware');

// GET /api/notifications - Get all notifications for user
router.get('/', authenticateUser, async (req, res) => {
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
            take: 20
        });
        res.json(notifications);
    } catch (error) {
        console.error('Fetch notifications error:', error);
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

// GET /api/notifications/unread-count - Get count of unread notifications
router.get('/unread-count', authenticateUser, async (req, res) => {
    try {
        const count = await prisma.notification.count({
            where: {
                userId: req.user.id,
                isRead: false
            }
        });
        res.json({ unreadCount: count });
    } catch (error) {
        res.status(500).json({ error: 'Count failed' });
    }
});

// POST /api/notifications/mark-read - Mark all as read
router.post('/mark-read', authenticateUser, async (req, res) => {
    try {
        await prisma.notification.updateMany({
            where: { userId: req.user.id, isRead: false },
            data: { isRead: true }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Update failed' });
    }
});

// POST /api/notifications/clear - Clear all notifications for user
router.post('/clear', authenticateUser, async (req, res) => {
    console.log(`[DEBUG] Clear notifications request for user: ${req.user.id}`);
    try {
        await prisma.notification.deleteMany({
            where: { userId: req.user.id }
        });
        console.log(`[DEBUG] Notifications cleared for user: ${req.user.id}`);
        res.json({ success: true });
    } catch (error) {
        console.error('Clear notifications error:', error);
        res.status(500).json({ error: 'Clear failed' });
    }
});

module.exports = router;
