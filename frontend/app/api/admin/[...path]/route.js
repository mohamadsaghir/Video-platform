import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function proxyRequest(request, { params }) {
    const resolvedParams = await params;
    const path = resolvedParams.path.join('/');
    const url = new URL(request.url);
    const searchParams = url.search;
    const backendUrl = `${process.env.BACKEND_URL}/api/admin/${path}${searchParams}`;
    
    console.log(`[ADMIN PROXY] Calling -> ${backendUrl}`);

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
            cache: 'no-store'
        };

        if (request.method !== 'GET' && request.method !== 'HEAD') {
            const bodyText = await request.text();
            fetchOptions.body = bodyText;
        }

        const backendRes = await fetch(backendUrl, fetchOptions);
        const responseText = await backendRes.text();
        
        console.log(`[ADMIN PROXY] Status: ${backendRes.status}`);

        let data;
        try {
            data = JSON.parse(responseText);
        } catch (e) {
            console.error(`[ADMIN PROXY ERROR] Backend returned non-JSON: ${responseText.substring(0, 100)}...`);
            return NextResponse.json({ success: false, error: 'Backend returned invalid data' }, { status: 502 });
        }

        const response = NextResponse.json(data, { status: backendRes.status });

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
        console.error(`[ADMIN PROXY FATAL]:`, error.message);
        return NextResponse.json({ success: false, error: 'Connection failed', detail: error.message }, { status: 502 });
    }
}

export { proxyRequest as GET, proxyRequest as POST, proxyRequest as PATCH, proxyRequest as DELETE };
