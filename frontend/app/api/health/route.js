import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const backendUrl = `${process.env.BACKEND_URL}/api/health`;
        const backendRes = await fetch(backendUrl);
        const data = await backendRes.json();
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ status: 'error', message: 'Backend unreachable' }, { status: 502 });
    }
}
