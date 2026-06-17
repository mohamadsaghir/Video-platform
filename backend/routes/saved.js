const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma-db');
const { authenticateUser } = require('../lib/middleware');
const jwt = require('jsonwebtoken');

// GET /api/saved - Get all saved videos for a user
router.get('/', authenticateUser, async (req, res) => {
    try {
        const saved = await prisma.savedVideo.findMany({
            where: { userId: req.user.id },
            include: {
                video: true
            },
            orderBy: {
                savedAt: 'desc'
            }
        });

        const videos = saved.map(item => item.video);
        res.json(videos);
    } catch (error) {
        console.error('Fetch saved videos error:', error);
        res.status(500).json({ error: 'Failed to fetch saved videos' });
    }
});

// POST /api/saved/toggle - Save/Unsave video
router.post('/toggle', authenticateUser, async (req, res) => {
    try {
        const { videoId } = req.body;

        if (!videoId) {
            return res.status(400).json({ error: 'Video ID is required' });
        }

        const existing = await prisma.savedVideo.findUnique({
            where: {
                userId_videoId: {
                    userId: req.user.id,
                    videoId: parseInt(videoId)
                }
            }
        });

        if (existing) {
            // Already saved, so unsave it
            await prisma.savedVideo.delete({
                where: { id: existing.id }
            });
            return res.json({ saved: false });
        } else {
            // Not saved, so save it
            await prisma.savedVideo.create({
                data: {
                    userId: req.user.id,
                    videoId: parseInt(videoId)
                }
            });
            return res.json({ saved: true });
        }
    } catch (error) {
        console.error('Toggle saved video error:', error);
        res.status(500).json({ error: 'Failed to toggle saved video status' });
    }
});

// GET /api/saved/check/:videoId - Check if a video is saved
router.get('/check/:videoId', async (req, res) => {
    try {
        const videoIdStr = req.params.videoId;
        if (!videoIdStr) return res.json({ isSaved: false });
        
        const videoId = parseInt(videoIdStr);
        if (isNaN(videoId)) return res.json({ isSaved: false });

        const token = req.cookies.user_token;
        if (!token) return res.json({ isSaved: false });

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (e) {
            return res.json({ isSaved: false });
        }

        if (!decoded || !decoded.userId) return res.json({ isSaved: false });

        const existing = await prisma.savedVideo.findUnique({
            where: {
                userId_videoId: {
                    userId: parseInt(decoded.userId),
                    videoId: videoId
                }
            }
        });
        res.json({ isSaved: !!existing });
    } catch (error) {
        console.error('[SAVED CHECK ERROR]:', error.message);
        res.status(500).json({ success: false, error: 'Check failed' });
    }
});

module.exports = router;
