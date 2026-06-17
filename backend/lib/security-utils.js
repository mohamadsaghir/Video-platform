/**
 * Security Utilities for Input Validation and Sanitization
 */
const loginAttempts = new Map();

function sanitizeInput(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[<>]/g, '').trim();
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Smart Rate Limiter: Allows 50 attempts per minute (more lenient for devs)
function rateLimit(ip, limit = 50, timeframe = 60 * 1000) {
    const now = Date.now();
    const attempts = loginAttempts.get(ip) || [];

    // Filter attempts within timeframe
    const recentAttempts = attempts.filter(time => now - time < timeframe);

    if (recentAttempts.length >= limit) {
        console.warn(`[SECURITY] Rate limit exceeded for IP: ${ip}`);
        return false;
    }

    recentAttempts.push(now);
    loginAttempts.set(ip, recentAttempts);
    return true;
}

function secureResponse(data, success = true, error = null) {
    return {
        success,
        data: success ? data : null,
        error: error ? (process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error) : null
    };
}

module.exports = { sanitizeInput, validateEmail, rateLimit, secureResponse };
