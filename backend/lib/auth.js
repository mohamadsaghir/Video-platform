import { jwtVerify } from 'jose';

// SECURITY: Enforce JWT_SECRET from environment variables
const secretStr = process.env.JWT_SECRET;

if (!secretStr && process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable is missing in production!');
}

const JWT_SECRET = new TextEncoder().encode(
    secretStr || 'development-only-unsafe-fallback'
);

/**
 * Centrally verifies admin status from cookies
 * Used by both middleware and API routes
 */
export async function verifyAdmin(request) {
    const token = request.cookies.get('admin_token')?.value;
    if (!token) return false;

    try {
        const { payload } = await jwtVerify(token, JWT_SECRET);

        // Ensure the token hasn't expired (jose's jwtVerify does this automatically)
        return !!payload.adminId;
    } catch (error) {
        // Log errors only in development to prevent side-channel leaks
        if (process.env.NODE_ENV !== 'production') {
            console.error('Admin verification failed:', error.message);
        }
        return false;
    }
}

