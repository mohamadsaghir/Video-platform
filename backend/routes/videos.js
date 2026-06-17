const express = require('express');
const router = express.Router();

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const { secureResponse } = require('../lib/security-utils');
const { processVideoToHLS } = require('../lib/video-processor');

const prisma = require('../lib/prisma-db');
if (!process.env.JWT_SECRET) throw new Error("FATAL: JWT_SECRET environment variable is missing.");
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware to verify Admin
const verifyAdmin = (req, res, next) => {
    const adminToken = req.cookies.admin_token || req.headers['x-admin-token'];
    if (!adminToken) {
        console.log('[AUTH] No admin token found in cookies or x-admin-token header');
        return res.status(401).json(secureResponse(null, false, 'Unauthorized'));
    }
    try {
        jwt.verify(adminToken, JWT_SECRET);
        next();
    } catch (e) {
        console.log('[AUTH] Token verification failed:', e.message);
        return res.status(401).json(secureResponse(null, false, 'Unauthorized'));
    }
};

// Configure Multer for local uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dest = path.join(__dirname, '../uploads');
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = ['video/mp4', 'video/mkv', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const allowedExtensions = ['.mp4', '.mkv', '.webm', '.mov', '.jpg', '.jpeg', '.png', '.webp', '.gif'];
    
    const fileExt = path.extname(file.originalname).toLowerCase();
    
    if (allowedMimeTypes.includes(file.mimetype) && allowedExtensions.includes(fileExt)) {
        cb(null, true);
    } else {
        cb(new Error(`Invalid file type or extension. Only videos and images are allowed.`), false);
    }
};

const upload = multer({ 
    storage, 
    fileFilter, 
    limits: { fileSize: 10 * 1024 * 1024 * 1024 } // 10GB limit 
});

// Helper for multer error handling
const handleMulterError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json(secureResponse(null, false, 'File too large. Max limit is 2GB.'));
        }
        return res.status(400).json(secureResponse(null, false, `Upload error: ${err.message}`));
    } else if (err) {
        return res.status(500).json(secureResponse(null, false, err.message));
    }
    next();
};

// GET /api/videos
router.get('/', async (req, res) => {
    try {
        const { search } = req.query;

        let videos = await prisma.video.findMany({
            orderBy: { createdAt: 'desc' }
        });

        if (search) {
            const lowerQuery = search.toLowerCase();
            videos = videos.filter(v => 
                v.title && v.title.toLowerCase().includes(lowerQuery)
            );
        }

        return res.json(secureResponse(videos));
    } catch (error) {
        console.error('VIDEOS_GET_ERROR:', error);
        return res.status(500).json(secureResponse(null, false, `Error fetching videos: ${error.message}`));
    }
});

// GET /api/videos/:id
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const video = await prisma.video.findUnique({
            where: { id: parseInt(id) }
        });

        if (!video) {
            return res.status(404).json(secureResponse(null, false, 'Video not found'));
        }
        return res.json(secureResponse(video));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, 'Error fetching video'));
    }
});

// DELETE /api/videos/:id
router.delete('/:id', verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.video.delete({
            where: { id: parseInt(id) }
        });
        return res.json(secureResponse({ success: true }));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, 'Error deleting video'));
    }
});

// PATCH /api/videos/:id
router.patch('/:id', verifyAdmin, upload.single('thumbnail'), async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, channelName, duration } = req.body;
        
        let updateData = {
            title,
            description,
            channelName,
            duration
        };

        // If a new thumbnail file was uploaded
        if (req.file) {
            updateData.thumbnail = `/uploads/${req.file.filename}`;
        } else if (req.body.thumbnail !== undefined) {
            // If the thumbnail URL/path was provided in the body
            updateData.thumbnail = req.body.thumbnail;
        }

        const video = await prisma.video.update({
            where: { id: parseInt(id) },
            data: updateData
        });

        return res.json(secureResponse(video));
    } catch (error) {
        console.error('PATCH_ERROR:', error);
        return res.status(500).json(secureResponse(null, false, 'Error updating video'));
    }
});

// POST /api/videos
router.post('/', verifyAdmin, (req, res, next) => {
    upload.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }])(req, res, (err) => {
        if (err) return handleMulterError(err, req, res, next);
        next();
    });
}, async (req, res) => {
    try {
        const title = req.body.title;
        const description = req.body.description;
        const channelName = req.body.channelName || 'Admin';
        const duration = req.body.duration || '0:00';

        const videoFile = req.files && req.files['video'] ? req.files['video'][0] : null;
        const thumbnailFile = req.files && req.files['thumbnail'] ? req.files['thumbnail'][0] : null;

        if (!videoFile) return res.status(400).json(secureResponse(null, false, 'Video file required'));

        const videoUrl = `/uploads/${videoFile.filename}`;
        let thumbnailUrl = `https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=1600&q=80`;
        
        if (thumbnailFile) {
            thumbnailUrl = `/uploads/${thumbnailFile.filename}`;
        }

        const video = await prisma.video.create({
            data: {
                title,
                description,
                url: videoUrl,
                thumbnail: thumbnailUrl,
                channelName,
                duration,
                views: 0,
                channelAvatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(channelName)}&background=random`
            }
        });

        // Trigger background processing for HLS
        if (videoFile) {
            const originalPath = path.join(__dirname, '../uploads', videoFile.filename);
            const outputDir = path.join(__dirname, '../uploads');
            processVideoToHLS(video.id, originalPath, outputDir).catch(err => {
                console.error(`[BACKGROUND PROCESSING ERROR] Video ${video.id}:`, err);
            });
        }

        // Create notifications for all users (Background task)
        prisma.user.findMany({ select: { id: true } }).then(users => {
            if (users.length > 0) {
                const notifications = users.map(user => ({
                    userId: user.id,
                    title: 'New Video Uploaded!',
                    message: `A new video "${title}" has been uploaded by ${channelName}.`
                }));
                return prisma.notification.createMany({
                    data: notifications
                }).then(() => {
                    const io = req.app.get('io');
                    if (io) {
                        io.emit('notification', { 
                            title: 'New Video Uploaded!', 
                            message: `A new video "${title}" has been uploaded by ${channelName}.` 
                        });
                    }
                });
            }
        }).catch(notificationError => {
            console.error('Failed to create notifications:', notificationError);
        });

        return res.json(secureResponse(video));
    } catch (error) {
        console.error('Upload Error:', error);
        return res.status(500).json(secureResponse(null, false, `Upload failed: ${error.message}`));
    }
});

module.exports = router;
