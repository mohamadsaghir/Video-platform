const jwt = require('jsonwebtoken');
const prisma = require('./prisma-db');
if (!process.env.JWT_SECRET) throw new Error("FATAL: JWT_SECRET environment variable is missing.");
const JWT_SECRET = process.env.JWT_SECRET;

async function authenticateUser(req, res, next) {
    const token = req.cookies.user_token;

    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            select: { id: true, email: true, name: true }
        });

        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error.message);
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

module.exports = { authenticateUser };
