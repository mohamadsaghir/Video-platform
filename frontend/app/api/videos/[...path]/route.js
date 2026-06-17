import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function proxyRequest(request, { params }) {
    const resolvedParams = await params;
    const path = resolvedParams.path.join('/');
    const backendUrl = `${process.env.BACKEND_URL}/api/videos/${path}`;
    
    console.log(`[VIDEO PROXY] Handling ${request.method} -> ${backendUrl}`);

    try {
        const headers = new Headers();
        const cookie = request.headers.get('cookie');
        if (cookie) headers.set('cookie', cookie);
        
        headers.set('content-type', request.headers.get('content-type') || 'application/json');
        headers.set('host', new URL(process.env.BACKEND_URL).host);

        const fetchOptions = {
            method: request.method,
            headers: headers,
            credentials: 'include',
            cache: 'no-store'
        };

        if (request.method !== 'GET' && request.method !== 'HEAD') {
            const bodyText = await request.text();
            fetchOptions.body = bodyText;
        }

        const backendRes = await fetch(backendUrl, fetchOptions);
        const data = await backendRes.json();
        
        const response = NextResponse.json(data, { status: backendRes.status });

        // Forward and clean Set-Cookie
        const setCookie = backendRes.headers.get('set-cookie');
        if (setCookie) {
            const cleanCookie = setCookie
                .replace(/Secure;/gi, '')
                .replace(/SameSite=None/gi, 'SameSite=Lax')
                .replace(/Domain=[^;]+;/gi, '');
            response.headers.set('set-cookie', cleanCookie);
        }

        return response;
    } catch (error) {
        console.error(`[VIDEO PROXY ERROR - ${path}]:`, error.message);
        return NextResponse.json({ success: false, error: 'Video Proxy failure' }, { status: 502 });
    }
}

export { proxyRequest as GET, proxyRequest as POST, proxyRequest as PATCH, proxyRequest as DELETE };
