'use client';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, X } from 'lucide-react';

export default function LiveNotificationListenerV2() {
    const [notification, setNotification] = useState(null);
    const [show, setShow] = useState(false);

    useEffect(() => {
        // Connect to the backend socket
        // Automatically use the public domain or local IP based on environment
        let socketUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.saghirdx2.win';
        
        // Direct IP bypass for localhost users to ensure speed
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            socketUrl = 'http://192.168.1.19:5000';
        }

        const socket = io(socketUrl, {
            transports: ['polling', 'websocket'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000
        });

        socket.on('connect', () => {
            console.log('[SOCKET] Connected to real-time notification server');
        });

        socket.on('notification', (data) => {
            console.log('[SOCKET] New notification received:', data);
            setNotification(data);
            setShow(true);
            
            // Play a subtle sound if possible
            try {
                const audio = new Audio('/notification.mp3');
                audio.play();
            } catch (e) {}

            // Auto hide after 8 seconds
            setTimeout(() => {
                setShow(false);
            }, 8000);
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    if (!show || !notification) return null;

    return (
        <div className="live-notification-toast">
            <div className="live-notification-content">
                <div className="live-notification-icon">
                    <Bell size={20} />
                </div>
                <div className="live-notification-text">
                    <div className="live-notification-title">{notification.title}</div>
                    <div className="live-notification-message">{notification.message}</div>
                </div>
                <button className="live-notification-close" onClick={() => setShow(false)}>
                    <X size={16} />
                </button>
            </div>

            <style jsx>{`
                .live-notification-toast {
                    position: fixed;
                    bottom: 24px;
                    right: 24px;
                    z-index: 9999;
                    animation: slideIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                }

                @keyframes slideIn {
                    from { transform: translateX(100%) opacity: 0; }
                    to { transform: translateX(0) opacity: 1; }
                }

                .live-notification-content {
                    background: rgba(20, 20, 25, 0.9);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-left: 4px solid var(--primary);
                    padding: 16px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                    max-width: 350px;
                }

                .live-notification-icon {
                    background: var(--primary);
                    color: white;
                    padding: 8px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .live-notification-text {
                    flex: 1;
                    min-width: 0;
                }

                .live-notification-title {
                    font-weight: 700;
                    font-size: 14px;
                    color: white;
                    margin-bottom: 2px;
                }

                .live-notification-message {
                    font-size: 13px;
                    color: var(--text-secondary);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .live-notification-close {
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 4px;
                    transition: all 0.2s;
                }

                .live-notification-close:hover {
                    background: rgba(255,255,255,0.05);
                    color: white;
                }
            `}</style>
        </div>
    );
}
