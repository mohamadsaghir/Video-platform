'use client';
import { useState, useEffect } from 'react';
import VideoCard from "@frontend/components/Video/VideoCard";

export default function SavedPage() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchSaved() {
            try {
                const res = await fetch('/api/saved');
                if (res.ok) {
                    const data = await res.json();
                    setVideos(data);
                } else if (res.status === 401) {
                    window.location.href = '/login';
                }
            } catch (error) {
                console.error("Failed to fetch saved videos", error);
            } finally {
                setLoading(false);
            }
        }

        fetchSaved();
    }, []);

    return (
        <div style={{ padding: '24px' }}>
            <h2 className="text-gradient" style={{ marginBottom: '24px', fontSize: '24px', fontWeight: 'bold' }}>Saved Videos</h2>

            {loading ? (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
                    Loading saved videos...
                </div>
            ) : videos.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>You haven&apos;t saved any videos yet.</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '24px'
                }}>
                    {videos.map((video) => (
                        <VideoCard key={video.id} video={video} />
                    ))}
                </div>
            )}
        </div>
    );
}
