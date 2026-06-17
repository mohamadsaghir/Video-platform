import { useState, useEffect } from 'react';
import styles from './VideoCard.module.css';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
// import { formatTimeAgo } from '@frontend/lib/time-utils';
import { getThumbnailUrl } from '@frontend/lib/video-utils';

let sharedSessionPromise = null;

export default function VideoCard({ video }) {
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        const checkSavedStatus = async () => {
            try {
                if (!sharedSessionPromise) {
                    // Shared promise to prevent multiple session checks
                    sharedSessionPromise = fetch('/api/auth/session').then(res => res.json()).catch(() => ({ isLoggedIn: false }));
                }

                const sessionData = await sharedSessionPromise;
                if (!sessionData.isLoggedIn) {
                    setIsSaved(false); // Default to false if not logged in
                    return;
                }

                const res = await fetch(`/api/saved/check/${video.id}`);
                if (res.ok) {
                    const data = await res.json();
                    setIsSaved(data.isSaved);
                }
            } catch (error) {
                // Silently fail
            }
        };

        if (video) {
            checkSavedStatus();
        }
    }, [video]);

    const handleSaveToggle = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
            const res = await fetch('/api/saved/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ videoId: video.id })
            });
            if (res.ok) {
                const data = await res.json();
                setIsSaved(data.saved);
            } else if (res.status === 401) {
                window.location.href = '/login';
            }
        } catch (error) {
            console.error('Failed to toggle save:', error);
        }
    };

    // Fallback data if no video provided
    const data = video || {
        title: "Video",
        channelName: "Admin",
        views: 0,
        createdAt: new Date(),
        duration: "0:00",
        thumbnail: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80",
    };

    const title = data.title;
    const thumbnail = getThumbnailUrl(data.thumbnail);
    const duration = data.duration;
    // const channelName = data.channelName || data.channel || 'Admin';
    // const avatar = data.channelAvatar || data.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(channelName)}&background=random`;
    // const views = data.views || 0;
    // const timeAgo = formatTimeAgo(data.createdAt);

    return (
        <div className={styles.cardContainer} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
                <Link href={`/watch/${data.id}`} className={styles.card} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div className={styles.thumbnailContainer} style={{ position: 'relative', width: '100%', aspectRatio: '16/9', overflow: 'hidden', borderRadius: '12px' }}>
                        <img
                            src={thumbnail}
                            alt={title}
                            onError={(e) => { e.target.onerror = null; e.target.src = "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&q=80"; }}
                            className={styles.thumbnail}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {duration && <span className={styles.duration} style={{ position: 'absolute', bottom: '8px', right: '8px', background: 'rgba(0,0,0,0.8)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>{duration}</span>}
                    </div>
                </Link>
                <button
                    className={`${styles.saveButton} ${isSaved ? styles.saved : ''}`}
                    onClick={handleSaveToggle}
                    title={isSaved ? "Remove from Saved" : "Save Video"}
                    style={{ position: 'absolute', top: '8px', right: '8px', zIndex: 10, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', padding: '6px', color: 'white', cursor: 'pointer' }}
                >
                    <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
                </button>
            </div>

            <Link href={`/watch/${data.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ display: 'flex', flexDirection: 'column', padding: '4px 0' }}>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '600', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {title}
                    </h3>
                </div>
            </Link>
        </div>
    );
}
