'use client';
import { useState, useEffect } from 'react';
import VideoCard from "@frontend/components/Video/VideoCard";

export default function HistoryPage() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // For now, we'll just show all videos as "History"
        // In a real app, this would fetch from a specific history endpoint or localStorage
        async function fetchHistory() {
            try {
                const res = await fetch('/api/history');
                if (res.ok) {
                    const data = await res.json();
                    setHistory(data);
                } else if (res.status === 401) {
                    window.location.href = '/login';
                }
            } catch (error) {
                console.error("Failed to fetch history", error);
            } finally {
                setLoading(false);
            }
        }

        fetchHistory();
    }, []);

    const clearHistory = async () => {
        if (!confirm('Are you sure you want to clear your entire watch history?')) return;
        try {
            const res = await fetch('/api/history', { method: 'DELETE' });
            if (res.ok) {
                setHistory([]);
            }
        } catch (error) {
            console.error("Failed to clear history", error);
        }
    };

    return (
        <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 className="text-gradient" style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>Watch History</h2>
                {history.length > 0 && (
                    <button 
                        onClick={clearHistory}
                        style={{
                            background: 'rgba(255, 68, 68, 0.1)',
                            color: '#ff4444',
                            border: '1px solid rgba(255, 68, 68, 0.2)',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600'
                        }}
                    >
                        Clear History
                    </button>
                )}
            </div>

            {loading ? (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>
                    Loading history...
                </div>
            ) : history.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>You haven&apos;t watched any videos yet.</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '24px'
                }}>
                    {history.map((video) => (
                        <VideoCard key={video.id} video={video} />
                    ))}
                </div>
            )}
        </div>
    );
}
