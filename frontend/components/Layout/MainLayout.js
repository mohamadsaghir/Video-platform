'use client';
import { useState, useEffect, Suspense } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import LiveNotificationListener from '../Notification/LiveNotificationListener';

export default function MainLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (mobile) setIsSidebarOpen(false);
            else setIsSidebarOpen(true);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };
    const closeSidebarOnMobile = () => {
        if (isMobile) setIsSidebarOpen(false);
    };

    return (
        <>
            <Suspense fallback={null}>
                <Navbar onMenuClick={toggleSidebar} />
            </Suspense>
            <LiveNotificationListener />

            <Sidebar isOpen={isSidebarOpen} isMobile={isMobile} onClose={closeSidebarOnMobile} />

            {/* Mobile Overlay Backdrop */}
            {isMobile && isSidebarOpen && (
                <div
                    onClick={closeSidebarOnMobile}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        backdropFilter: 'blur(4px)',
                        zIndex: 35
                    }}
                />
            )}

            <main style={{
                paddingTop: 'var(--header-height)',
                paddingLeft: (isSidebarOpen && !isMobile) ? 'var(--sidebar-width)' : '0',
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                transition: 'padding-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}>

                {children}
            </main>
        </>
    );
}

