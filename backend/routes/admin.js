const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { secureResponse } = require('../lib/security-utils');
const prisma = require('../lib/prisma-db');

const JWT_SECRET = process.env.JWT_SECRET;

const verifyAdmin = (req, res, next) => {
    const token = req.cookies.admin_token || req.headers['x-admin-token'];
    if (!token) return res.status(401).json(secureResponse(null, false, 'Unauthorized'));
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.adminId = decoded.adminId;
        next();
    } catch (e) {
        return res.status(401).json(secureResponse(null, false, 'Invalid Session'));
    }
};

const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 login requests per windowMs
    message: { error: 'Too many login attempts, please try again after 15 minutes' }
});

// POST /api/admin/login
router.post('/login', loginLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;
        const normalized = username.toLowerCase().trim();
        const admin = await prisma.admin.findUnique({ where: { username: normalized } });

        const isMatch = admin ? await bcrypt.compare(password.trim(), admin.passwordHash) : false;

        if (!admin || !isMatch) {
            return res.status(401).json(secureResponse(null, false, 'Invalid credentials'));
        }
        const token = jwt.sign({ adminId: admin.id, username: admin.username, role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
        res.cookie('admin_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 12 * 60 * 60 * 1000, path: '/' });
        return res.json(secureResponse({ username: admin.username, token }));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, 'Server Error'));
    }
});

// GET /api/admin/token (To sync token to localStorage without relogin)
router.get('/token', verifyAdmin, (req, res) => {
    const token = req.cookies.admin_token || req.headers['x-admin-token'];
    return res.json(secureResponse({ token }));
});

// GET /api/admin/stats
router.get('/stats', verifyAdmin, async (req, res) => {
    try {
        const userCount = await prisma.user.count();
        const videoCount = await prisma.video.count();
        const videos = await prisma.video.findMany({ select: { views: true } });
        const totalViews = videos.reduce((acc, v) => acc + (v.views || 0), 0);
        return res.json(secureResponse({ users: userCount, videos: videoCount, views: totalViews, revenue: 0 }));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, error.message));
    }
});

// GET /api/admin/users
router.get('/users', verifyAdmin, async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, email: true, name: true, createdAt: true, subscriptionExpiry: true },
            orderBy: { createdAt: 'desc' }
        });
        return res.json(secureResponse(users));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, error.message));
    }
});

// POST /api/admin/users (Create User)
router.post('/users', verifyAdmin, async (req, res) => {
    try {
        const { name, email, password, planMonths } = req.body;

        // Validate required fields
        if (!name || !name.trim()) {
            return res.status(400).json(secureResponse(null, false, 'Name is required'));
        }
        if (!email || !email.trim()) {
            return res.status(400).json(secureResponse(null, false, 'Email is required'));
        }
        if (!password || password.length < 6) {
            return res.status(400).json(secureResponse(null, false, 'Password must be at least 6 characters'));
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json(secureResponse(null, false, 'Invalid email format'));
        }

        // Check if email already exists
        const existingUser = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
        if (existingUser) {
            return res.status(400).json(secureResponse(null, false, 'Email already registered'));
        }

        const hash = await bcrypt.hash(password, 10);
        
        let expiry = null;
        if (planMonths && parseInt(planMonths) > 0) {
            expiry = new Date();
            expiry.setMonth(expiry.getMonth() + parseInt(planMonths));
        }

        const user = await prisma.user.create({
            data: {
                name: name.trim(),
                email: email.toLowerCase().trim(),
                passwordHash: hash,
                subscriptionExpiry: expiry
            }
        });
        return res.json(secureResponse({ id: user.id, name: user.name, email: user.email, subscriptionExpiry: user.subscriptionExpiry }));
    } catch (error) {
        console.error('[ADMIN] POST /users error:', error.message);
        return res.status(500).json(secureResponse(null, false, 'Failed to create user'));
    }
});

// PATCH /api/admin/users (Update/Recharge/Reset Pass)
router.patch('/users', verifyAdmin, async (req, res) => {
    try {
        const { userId, planMonths, newPassword } = req.body;

        // Validate userId
        if (!userId) {
            return res.status(400).json(secureResponse(null, false, 'userId is required'));
        }
        const parsedId = parseInt(userId);
        if (isNaN(parsedId)) {
            return res.status(400).json(secureResponse(null, false, 'userId must be a number'));
        }

        // At least one field to update must be provided
        if (!planMonths && !newPassword) {
            return res.status(400).json(secureResponse(null, false, 'No update fields provided (planMonths or newPassword required)'));
        }

        // Check user exists
        const user = await prisma.user.findUnique({ where: { id: parsedId } });
        if (!user) {
            return res.status(404).json(secureResponse(null, false, 'User not found'));
        }

        let updateData = {};

        if (planMonths && parseInt(planMonths) > 0) {
            let currentExpiry = user.subscriptionExpiry ? new Date(user.subscriptionExpiry) : new Date();
            if (currentExpiry < new Date()) currentExpiry = new Date();
            currentExpiry.setMonth(currentExpiry.getMonth() + parseInt(planMonths));
            updateData.subscriptionExpiry = currentExpiry;
        }

        if (newPassword) {
            if (newPassword.length < 6) {
                return res.status(400).json(secureResponse(null, false, 'New password must be at least 6 characters'));
            }
            updateData.passwordHash = await bcrypt.hash(newPassword, 10);
        }

        const updatedUser = await prisma.user.update({
            where: { id: parsedId },
            data: updateData
        });

        return res.json(secureResponse({ 
            id: updatedUser.id,
            email: updatedUser.email,
            expiry: updatedUser.subscriptionExpiry 
        }));
    } catch (error) {
        console.error('[ADMIN] PATCH /users error:', error.message);
        return res.status(500).json(secureResponse(null, false, 'Failed to update user'));
    }
});

// DELETE /api/admin/users
router.delete('/users', verifyAdmin, async (req, res) => {
    try {
        const { id } = req.query;
        await prisma.user.delete({ where: { id: parseInt(id) } });
        return res.json(secureResponse({ success: true }));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, 'Failed to delete user'));
    }
});

// GET /api/admin/admins
router.get('/admins', verifyAdmin, async (req, res) => {
    try {
        const admins = await prisma.admin.findMany({ select: { id: true, username: true } });
        return res.json(secureResponse(admins));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, error.message));
    }
});

// POST /api/admin/admins (Create new Admin)
router.post('/admins', verifyAdmin, async (req, res) => {
    try {
        const { username, password } = req.body;
        const hash = await bcrypt.hash(password, 10);
        const admin = await prisma.admin.create({
            data: {
                username: username.toLowerCase().trim(),
                passwordHash: hash
            }
        });
        return res.json(secureResponse({ id: admin.id, username: admin.username }));
    } catch (error) {
        return res.status(400).json(secureResponse(null, false, 'Admin already exists or invalid data'));
    }
});

// DELETE /api/admin/admins
router.delete('/admins', verifyAdmin, async (req, res) => {
    try {
        const { id } = req.query;
        // Optional: Prevent deleting the main admin (e.g. ID 1) if necessary
        if (parseInt(id) === 1) {
            return res.status(403).json(secureResponse(null, false, 'Cannot delete main admin'));
        }
        await prisma.admin.delete({ where: { id: parseInt(id) } });
        return res.json(secureResponse({ success: true }));
    } catch (error) {
        return res.status(500).json(secureResponse(null, false, 'Failed to delete admin'));
    }
});

// POST /api/admin/broadcast (Send notification to all users)
router.post('/broadcast', verifyAdmin, async (req, res) => {
    try {
        const { title, message } = req.body;
        if (!title || !message) return res.status(400).json(secureResponse(null, false, 'Title and Message are required'));

        const users = await prisma.user.findMany({ select: { id: true } });
        
        if (users.length > 0) {
            const notifications = users.map(user => ({
                userId: user.id,
                title: title,
                message: message,
                isRead: false
            }));

            await prisma.notification.createMany({ data: notifications });
            
            // Emit real-time notification
            const io = req.app.get('io');
            if (io) {
                io.emit('notification', { title, message });
            }

            return res.json(secureResponse({ success: true, count: users.length }));
        }

        return res.json(secureResponse({ success: true, count: users.length }));
    } catch (error) {
        console.error('BROADCAST_ERROR:', error);
        return res.status(500).json(secureResponse(null, false, 'Failed to send broadcast'));
    }
});

module.exports = router;
