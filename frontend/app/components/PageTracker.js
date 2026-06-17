'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function PageTracker() {
    const pathname = usePathname();
    const lastTracked = useRef('');

    useEffect(() => {
        // Avoid duplicate tracking for same path
        if (pathname === lastTracked.current) return;
        lastTracked.current = pathname;

        // Don't track admin pages or API routes
        if (pathname.startsWith('/admin') || pathname.startsWith('/api')) return;

        // Fire and forget
        fetch('/api/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: pathname })
        }).catch(() => { /* silent fail */ });
    }, [pathname]);

    return null;
}
