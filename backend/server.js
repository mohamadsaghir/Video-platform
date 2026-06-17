require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const compression = require('compression');
const helmet = require('helmet'); // ADDED HELMET
const rateLimit = require('express-rate-limit'); // ADDED GLOBAL RATE LIMIT

const app = express();

// --- Security Middleware ---
// 1. HTTP Headers protection
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Allows images/videos to be loaded by the frontend
    contentSecurityPolicy: false, // CSP is handled by Next.js middleware on the frontend
    hidePoweredBy: true, // Remove X-Powered-By: Express
}));

// Explicitly remove X-Powered-By for any case
app.disable('x-powered-by');

// 2. Global Rate Limiter (Protection against DDoS and Brute Force on API)
const globalLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 1000, // Limit each IP to 1000 requests per window
    message: { error: 'Too many requests from this IP, please try again later.' }
});
app.use('/api/', globalLimiter); // Apply only to /api/ routes

app.use(compression()); // Enable Gzip compression
const server = http.createServer(app);

// Initialize Socket.io on the MAIN server instance (Port 5000)
// This avoids port 5050 and mixed content issues over HTTPS
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:3000", "http://192.168.1.19:3000", "https://reednet.win", "https://api.saghirdx2.win"],
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['polling', 'websocket']
});

// Attach io to app for access in routes
app.set('io', io);

// Request logger for debugging
app.use((req, res, next) => {
    if (req.url.includes('notifications-stream')) {
        console.log(`[SOCKET_REQ] ${req.method} ${req.url}`);
    }
    next();
});

io.on('connection', (socket) => {
    console.log('[SOCKET] User connected:', socket.id);
    
    socket.on('join', (userId) => {
        socket.join(`user_${userId}`);
        console.log(`[SOCKET] User ${userId} joined room`);
    });

    socket.on('disconnect', () => {
        console.log('[SOCKET] User disconnected');
    });
});

app.get('/api/socket-check', (req, res) => {
    res.json({ 
        status: 'online', 
        socketsConnected: io.engine.clientsCount,
        time: new Date().toISOString()
    });
});

const PORT = process.env.PORT || 5000;

const allowedOrigins = [
    "https://reednet.win",
    "https://api.saghirdx2.win",
    "http://localhost:3000",
    "http://192.168.1.19:3000"
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, etc)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`CORS: Origin ${origin} not allowed`), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Token'],
}));

// Prevent large payload attacks
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

// Serve static files securely (ensure no executable scripts are served)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res, path, stat) => {
        // Force download or inline display, but prevent execution
        res.setHeader('X-Content-Type-Options', 'nosniff');
    }
}));

// Routes
app.use('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/videos', require('./routes/videos'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/saved', require('./routes/saved'));
app.use('/api/track', require('./routes/tracking'));
app.use('/api/history', require('./routes/history'));

app.get('/', (req, res) => res.send('API Online'));

server.timeout = 0;
server.keepAliveTimeout = 0;

server.listen(PORT, '0.0.0.0', () => {
    console.log(`[SERVER] Running on port ${PORT}`);
});
