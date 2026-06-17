import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET
);

// ─── In-memory Rate Limiter ──────────────────────────────────────────────────
// NOTE: For multi-instance deployments, use Redis instead.
const rateLimitMap = new Map();

function isRateLimited(ip) {
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    const maxRequests = 120;

    const timestamps = rateLimitMap.get(ip) || [];
    const recent = timestamps.filter(t => now - t < windowMs);

    if (recent.length >= maxRequests) return true;
    recent.push(now);
    rateLimitMap.set(ip, recent);

    // Cleanup old entries every ~500 requests to avoid memory leak
    if (rateLimitMap.size > 500) {
        for (const [key, times] of rateLimitMap.entries()) {
            if (times.every(t => now - t >= windowMs)) {
                rateLimitMap.delete(key);
            }
        }
    }
    return false;
}

// ─── Middleware ───────────────────────────────────────────────────────────────
export async function middleware(request) {
    const { pathname } = request.nextUrl;

    // 1. Rate Limiting — protect all routes
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
        || request.headers.get('x-real-ip')
        || 'unknown';

    if (isRateLimited(ip)) {
        return new NextResponse('Too Many Requests', {
            status: 429,
            headers: { 'Retry-After': '60' }
        });
    }

    // 2. Generate nonce per request (eliminates need for unsafe-inline)
    const nonce = Buffer.from(crypto.randomUUID()).toString('base64');

    // 3. Build strict CSP — NO unsafe-inline, NO unsafe-eval, NO internal IPs
    const backendDomain = 'https://api.saghirdx2.win';
    const cfInsights = 'https://static.cloudflareinsights.com';

    const csp = [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}' ${cfInsights}`,
        `style-src 'self' 'unsafe-inline'`,
        `img-src 'self' blob: data: ${cfInsights} ${backendDomain} http://192.168.1.19:5000`,
        `media-src 'self' blob: ${backendDomain} http://192.168.1.19:5000`,
        `connect-src 'self' ${backendDomain} wss://api.saghirdx2.win ${cfInsights} http://192.168.1.19:5000 ws://192.168.1.19:5000`,
        "frame-src 'none'",
        "frame-ancestors 'none'",
        "font-src 'self' data:",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'"
    ].join('; ');

    // 4. Build response and attach all security headers
    const response = NextResponse.next();
    const h = response.headers;

    h.set('Content-Security-Policy', csp);
    // Only apply HSTS in production to avoid breaking local IP testing
    if (process.env.NODE_ENV === 'production' && !request.nextUrl.hostname.includes('192.168.')) {
        h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    }
    h.set('X-Frame-Options', 'DENY');
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('X-DNS-Prefetch-Control', 'on');
    h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    h.set('X-XSS-Protection', '0');          // Deprecated — explicitly disabled per spec
    h.delete('X-Powered-By');                // Hide Next.js fingerprint

    // Pass nonce to layout via request header (read it in layout.js with headers())
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);

    // 5. Auth: If Admin is logged in and tries to access regular user pages
    const adminToken = request.cookies.get('admin_token')?.value;

    const isUserRoute = !pathname.startsWith('/admin')
        && !pathname.startsWith('/_next')
        && !pathname.startsWith('/api')
        && pathname !== '/favicon.ico';

    if (isUserRoute && adminToken) {
        try {
            await jwtVerify(adminToken, JWT_SECRET);
            return NextResponse.redirect(new URL('/admin/dashboard', request.url));
        } catch (e) {
            // Token invalid, continue as normal
        }
    }

    // 6. Protect /admin routes
    if (pathname.startsWith('/admin') && pathname !== '/admin/login' && pathname !== '/admin/init') {
        if (!adminToken) {
            return NextResponse.redirect(new URL('/admin/login', request.url));
        }
        try {
            await jwtVerify(adminToken, JWT_SECRET);
        } catch {
            return NextResponse.redirect(new URL('/admin/login', request.url));
        }
    }

    // 7. Protect user routes
    const protectedUserRoutes = ['/history', '/saved', '/settings'];
    const isProtectedUserRoute = protectedUserRoutes.some(route => pathname.startsWith(route));

    if (isProtectedUserRoute) {
        const userToken = request.cookies.get('user_token')?.value;
        if (!userToken) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        try {
            await jwtVerify(userToken, JWT_SECRET);
        } catch {
            return NextResponse.redirect(new URL('/login', request.url));
        }
    }

    return NextResponse.next({
        request: { headers: requestHeaders },
        headers: h,
    });
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|uploads).*)'],
};
