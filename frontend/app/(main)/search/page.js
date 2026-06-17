'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import VideoCard from "@frontend/components/Video/VideoCard";

function SearchResults() {
    const searchParams = useSearchParams();
    const query = searchParams.get('q');
    
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!query) {
            setVideos([]);
            setLoading(false);
            return;
        }

        async function fetchResults() {
            setLoading(true);
            try {
                const res = await fetch(`/api/videos?search=${encodeURIComponent(query)}`);
                if (res.ok) {
                    const data = await res.json();
                    let rawVideos = [];
                    if (data.success !== false && Array.isArray(data.data)) {
                        rawVideos = data.data;
                    } else if (Array.isArray(data)) {
                        rawVideos = data;
                    } else if (data.data) {
                        rawVideos = data.data;
                    }
                    
                    const lowerQuery = query.toLowerCase();
                    const filtered = rawVideos.filter(v => v.title && v.title.toLowerCase().includes(lowerQuery));
                    setVideos(filtered);
                }
            } catch (error) {
                console.error("Failed to fetch search results", error);
            } finally {
                setLoading(false);
            }
        }

        fetchResults();
    }, [query]);

    return (
        <div style={{ padding: '24px' }}>
            <h2 className="text-gradient" style={{ marginBottom: '24px', fontSize: '24px', fontWeight: 'bold' }}>
                Search Results for &quot;{query}&quot;
            </h2>

            {loading ? (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
                    Searching...
                </div>
            ) : videos.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>No videos found matching your search.</p>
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

export default function SearchPage() {
    return (
        <Suspense fallback={<div style={{ padding: '24px', color: 'var(--text-secondary)' }}>Loading search...</div>}>
            <SearchResults />
        </Suspense>
    );
}
