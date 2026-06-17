import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function proxyRequest(request, { params }) {
    const resolvedParams = await params;
    const path = resolvedParams.path.join('/');
    const backendUrl = `${process.env.BACKEND_URL}/api/auth/${path}`;
    
    console.log(`[AUTH PROXY] Handling ${request.method} -> ${backendUrl}`);

    try {
        const headers = new Headers();
        
        // Manual forward of essential headers
        const cookie = request.headers.get('cookie');
        if (cookie) headers.set('cookie', cookie);
        
        headers.set('content-type', request.headers.get('content-type') || 'application/json');
        headers.set('host', new URL(process.env.BACKEND_URL).host);

        const fetchOptions = {
            method: request.method,
            headers: headers,
            credentials: 'include',
            cache: 'no-store',
            redirect: 'follow'
        };

        if (request.method !== 'GET' && request.method !== 'HEAD') {
            const contentType = request.headers.get('content-type');
            if (contentType?.includes('application/json')) {
                const body = await request.json();
                fetchOptions.body = JSON.stringify(body);
            } else {
                fetchOptions.body = await request.blob();
            }
        }

        const backendRes = await fetch(backendUrl, fetchOptions);
        const data = await backendRes.json();
        
        console.log(`[AUTH PROXY] Backend responded with ${backendRes.status}`);

        const response = NextResponse.json(data, { status: backendRes.status });

        // Forward Set-Cookie with cleaning
        backendRes.headers.forEach((value, key) => {
            if (key.toLowerCase() === 'set-cookie') {
                const cleanCookie = value
                    .replace(/Secure;/gi, '')
                    .replace(/SameSite=None/gi, 'SameSite=Lax')
                    .replace(/Domain=[^;]+;/gi, '');
                response.headers.append('set-cookie', cleanCookie);
            }
        });

        return response;
    } catch (error) {
        console.error(`[AUTH PROXY ERROR - ${path}]:`, error.message);
        return NextResponse.json({ success: false, error: 'Auth Proxy failure', details: error.message }, { status: 502 });
    }
}

export { proxyRequest as GET, proxyRequest as POST, proxyRequest as PATCH, proxyRequest as DELETE };
