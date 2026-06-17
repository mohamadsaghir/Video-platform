const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma-db');
const { authenticateUser } = require('../lib/middleware');

// GET /api/history - Get user watch history
router.get('/', authenticateUser, async (req, res) => {
    try {
        const history = await prisma.watchHistory.findMany({
            where: { userId: req.user.id },
            include: {
                video: true
            },
            orderBy: {
                watchedAt: 'desc'
            },
            take: 50 // Limit to last 50
        });

        // Return only the unique videos in history
        const uniqueVideos = [];
        const seenVideos = new Set();

        for (const item of history) {
            if (!seenVideos.has(item.videoId)) {
                uniqueVideos.push(item.video);
                seenVideos.add(item.videoId);
            }
        }

        res.json(uniqueVideos);
    } catch (error) {
        console.error('Fetch history error:', error);
        res.status(500).json({ error: 'Failed to fetch watch history' });
    }
});

// POST /api/history - Add video to history
router.post('/', authenticateUser, async (req, res) => {
    try {
        const { videoId } = req.body;

        if (!videoId) {
            return res.status(400).json({ error: 'Video ID is required' });
        }

        const vid = parseInt(videoId);

        // Check if user recently watched this video (within 30 mins) to prevent view inflation
        const recentHistory = await prisma.watchHistory.findFirst({
            where: {
                userId: req.user.id,
                videoId: vid,
                watchedAt: {
                    gte: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
                }
            }
        });

        if (!recentHistory) {
            // Increment the video's view counter ONLY if not watched recently
            await prisma.video.update({
                where: { id: vid },
                data: { views: { increment: 1 } }
            });
        }

        // Add to history
        await prisma.watchHistory.create({
            data: {
                userId: req.user.id,
                videoId: vid
            }
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Add history error:', error);
        res.status(500).json({ error: 'Failed to update watch history' });
    }
});

// DELETE /api/history - Clear all watch history for user
router.delete('/', authenticateUser, async (req, res) => {
    try {
        await prisma.watchHistory.deleteMany({
            where: { userId: req.user.id }
        });
        res.json({ success: true });
    } catch (error) {
        console.error('Clear history error:', error);
        res.status(500).json({ error: 'Failed to clear watch history' });
    }
});

module.exports = router;
