const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 login requests per windowMs
    message: { error: 'Too many login attempts, please try again after 15 minutes' }
});

const prisma = require('../lib/prisma-db');
if (!process.env.JWT_SECRET) throw new Error("FATAL: JWT_SECRET environment variable is missing.");
const JWT_SECRET = process.env.JWT_SECRET;

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

        const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const passwordMatch = await bcrypt.compare(password.trim(), user.passwordHash);
        
        if (!passwordMatch) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({
            userId: user.id, email: user.email, name: user.name
        }, JWT_SECRET, { expiresIn: '24h' });

        res.cookie('user_token', token, {
            httpOnly: true, secure: false, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000, path: '/'
        });

        return res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /api/auth/profile
router.get('/profile', async (req, res) => {
    try {
        const token = req.cookies.user_token || req.headers['authorization']?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Unauthorized' });

        const payload = jwt.verify(token, JWT_SECRET);
        const user = await prisma.user.findUnique({
            where: { id: Number(payload.userId) },
            select: { id: true, email: true, name: true, subscriptionExpiry: true }
        });

        if (!user) return res.status(404).json({ error: 'User not found' });
        return res.json({ user });
    } catch (error) {
        return res.status(401).json({ error: 'Invalid session' });
    }
});

// PATCH /api/auth/profile
router.patch('/profile', async (req, res) => {
    try {
        const token = req.cookies.user_token || req.headers['authorization']?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Unauthorized' });

        const payload = jwt.verify(token, JWT_SECRET);
        const { name, currentPassword, newPassword } = req.body;

        const user = await prisma.user.findUnique({ where: { id: Number(payload.userId) } });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const dataToUpdate = {};
        if (name && name !== user.name) dataToUpdate.name = name;

        if (newPassword) {
            if (!currentPassword) return res.status(400).json({ error: 'Current password is required' });
            
            // CRITICAL: Use trim and ensure comparison is correct
            const isMatch = await bcrypt.compare(currentPassword.trim(), user.passwordHash);
            if (!isMatch) {
                console.error(`[AUTH] Password mismatch for UID: ${user.id}`);
                return res.status(401).json({ error: 'Incorrect current password' });
            }
            dataToUpdate.passwordHash = await bcrypt.hash(newPassword.trim(), 10);
        }

        if (Object.keys(dataToUpdate).length === 0) return res.status(400).json({ error: 'No changes provided' });

        const updatedUser = await prisma.user.update({ where: { id: user.id }, data: dataToUpdate });
        
        // Refresh token
        const newToken = jwt.sign({
            userId: updatedUser.id, email: updatedUser.email, name: updatedUser.name
        }, JWT_SECRET, { expiresIn: '24h' });

        res.cookie('user_token', newToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000, path: '/' });
        return res.json({ success: true, user: { id: updatedUser.id, email: updatedUser.email, name: updatedUser.name } });
    } catch (error) {
        console.error('Profile update error:', error);
        return res.status(500).json({ error: 'Update failed' });
    }
});

// Session route (Keep existing logic but clean up)
router.get('/session', async (req, res) => {
    const userToken = req.cookies.user_token;
    const adminToken = req.cookies.admin_token;
    
    if (adminToken) {
        try {
            const p = jwt.verify(adminToken, JWT_SECRET);
            return res.json({ isLoggedIn: true, role: 'admin', user: { id: p.adminId, username: p.username } });
        } catch(e){}
    }
    
    if (userToken) {
        try {
            const p = jwt.verify(userToken, JWT_SECRET);
            const user = await prisma.user.findUnique({ where: { id: Number(p.userId) }, select: { id: true, email: true, name: true, subscriptionExpiry: true } });
            if (user) return res.json({ isLoggedIn: true, role: 'user', user });
        } catch(e){}
    }
    
    return res.json({ isLoggedIn: false, role: null, user: null });
});

router.post('/logout', (req, res) => {
    res.clearCookie('user_token', { path: '/' });
    res.clearCookie('admin_token', { path: '/' });
    return res.json({ success: true });
});

module.exports = router;
