'use client';
import { useState, useEffect, use } from 'react';
import VideoPlayer from "@frontend/components/Video/VideoPlayer";
import VideoCard from "@frontend/components/Video/VideoCard";
import { Lock, ArrowLeft, Send, ChevronUp, ChevronDown, Bookmark } from 'lucide-react';
import Link from 'next/link';
import { formatTimeAgo } from '@frontend/lib/time-utils';

export default function WatchPage({ params: paramsPromise }) {
    const params = use(paramsPromise);
    const id = params.id;
    const [session, setSession] = useState({ isLoggedIn: false });
    const [video, setVideo] = useState(null);
    const [relatedVideos, setRelatedVideos] = useState([]);
    const [showDetails, setShowDetails] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [accessStatus, setAccessStatus] = useState('checking'); // checking, allowed, expired, guest

    useEffect(() => {
        async function fetchData() {
            try {
                // Check session
                const sessionRes = await fetch('/api/auth/session');
                const sessionData = await sessionRes.json();
                setSession(sessionData);

                if (!sessionData.isLoggedIn) {
                    setAccessStatus('guest');
                } else if (sessionData.role === 'admin') {
                    setAccessStatus('allowed'); // Admin has full access
                } else {
                    // Check subscription expiry
                    const expiry = sessionData.user?.subscriptionExpiry;
                    if (!expiry || new Date(expiry) < new Date()) {
                        setAccessStatus('expired');
                    } else {
                        setAccessStatus('allowed');
                    }
                }

                // If allowed, fetch video and related videos
                if (sessionData.isLoggedIn) {
                    const [videoRes, allVideosRes, savedRes] = await Promise.all([
                        fetch(`/api/videos/${id}`),
                        fetch('/api/videos'),
                        fetch(`/api/saved/check/${id}`)
                    ]);
                    
                    const result = await videoRes.json();
                    if (result.success) {
                        setVideo(result.data);
                        // Record to history
                        recordHistory(id);
                    }

                    const allVideosResult = await allVideosRes.json();
                    if (allVideosResult.success) {
                        setRelatedVideos(allVideosResult.data.filter(v => v.id.toString() !== id.toString()));
                    }

                    const savedResult = await savedRes.json();
                    if (savedResult && typeof savedResult.isSaved !== 'undefined') {
                        setIsSaved(savedResult.isSaved);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch data", error);
            } finally {
                setLoading(false);
            }
        }

        async function recordHistory(videoId) {
            try {
                await fetch('/api/history', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ videoId })
                });
            } catch (err) {
                console.error("Failed to record history", err);
            }
        }

        fetchData();
    }, [id]);

    const handleSave = async (e) => {
        if (e) e.stopPropagation();
        try {
            const res = await fetch('/api/saved/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ videoId: id })
            });
            const data = await res.json();
            if (!data.error) {
                setIsSaved(data.saved);
            }
        } catch (error) {
            console.error('Save toggle error:', error);
        }
    };

    if (loading) {
        return (
            <div style={{ padding: '48px', textAlign: 'center', marginTop: '40px' }}>
                <div style={{ color: 'var(--text-secondary)' }}>Verifying subscription access...</div>
            </div>
        );
    }

    if (accessStatus === 'guest') {
        return (
            <div style={{ padding: '48px', textAlign: 'center', marginTop: '40px' }}>
                <div className="glass" style={{ padding: '48px', borderRadius: '24px', display: 'inline-block', maxWidth: '500px' }}>
                    <h2 className="text-gradient" style={{ fontSize: '24px', fontWeight: '800', marginBottom: '16px' }}>Sign in required</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Please sign in to watch this video.</p>
                    <button onClick={() => window.location.href = '/login'} style={buttonStyle}>Sign In</button>
                </div>
            </div>
        );
    }

    if (accessStatus === 'expired') {
        return (
            <div style={{ padding: '48px', textAlign: 'center', marginTop: '40px' }}>
                <div className="glass" style={{ padding: '48px', borderRadius: '24px', display: 'inline-block', maxWidth: '550px' }}>
                    <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ padding: '20px', background: 'rgba(255, 68, 68, 0.1)', borderRadius: '50%', color: '#ff4444' }}>
                            <Lock size={48} />
                        </div>
                    </div>
                    <h2 className="text-gradient" style={{ fontSize: '32px', fontWeight: '800', marginBottom: '16px' }}>Subscription Expired</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '16px', lineHeight: '1.6', marginBottom: '32px' }}>
                        Your subscription has expired or you don&apos;t have an active plan.
                        Please contact the administrator to recharge your account and continue watching.
                    </p>
                    <Link href="/" style={{ ...buttonStyle, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <ArrowLeft size={20} /> Back to Library
                    </Link>
                </div>
            </div>
        );
    }

    if (!video) {
        return <div style={{ padding: '48px', textAlign: 'center' }}>Video not found.</div>;
    }

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px' }}>
            <div style={{ marginBottom: '24px' }}>
                <VideoPlayer 
                    src={video.url?.startsWith('/uploads') ? `/api/uploads${video.url.replace('/uploads', '')}` : video.url} 
                    poster={video.thumbnail?.startsWith('/uploads') ? `/api/uploads${video.thumbnail.replace('/uploads', '')}` : video.thumbnail} 
                />
            </div>

            <div className="glass" style={{ padding: '24px', borderRadius: 'var(--radius-lg)', position: 'relative' }}>
                <button 
                    onClick={() => setShowDetails(!showDetails)}
                    style={{ 
                        position: 'absolute', 
                        top: '24px', 
                        right: '24px', 
                        background: 'rgba(255,255,255,0.1)', 
                        border: 'none', 
                        color: 'white', 
                        cursor: 'pointer',
                        padding: '8px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'background 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                    onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                    title={showDetails ? "Hide Details" : "Show Details"}
                >
                    {showDetails ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: showDetails ? '8px' : '0', paddingRight: '40px' }}>
                    <h2 style={{ fontSize: showDetails ? '24px' : '20px', fontWeight: 'bold', color: 'white', margin: 0 }}>
                        {video.title}
                    </h2>
                    <button 
                        onClick={handleSave}
                        style={{ 
                            background: 'transparent', 
                            border: 'none', 
                            color: isSaved ? 'var(--primary)' : 'var(--text-secondary)', 
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            padding: '4px',
                            transition: 'transform 0.2s, color 0.2s',
                            transform: isSaved ? 'scale(1.1)' : 'scale(1)'
                        }}
                        title={isSaved ? "Unsave Video" : "Save Video"}
                    >
                        <Bookmark size={24} fill={isSaved ? 'var(--primary)' : 'none'} />
                    </button>
                </div>

                {showDetails && (
                    <>
                        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px', display: 'flex', gap: '16px' }}>
                            <span>{video.channelName}</span>
                            <span>•</span>
                            <span>{new Date(video.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: 'var(--primary)' }}>Description</h3>
                        <p style={{ fontSize: '15px', lineHeight: '1.7', whiteSpace: 'pre-wrap', color: 'rgba(255,255,255,0.8)' }}>
                            {video.description}
                        </p>
                    </>
                )}
            </div>

            {relatedVideos.length > 0 && (
                <div style={{ marginTop: '48px' }}>
                    <h3 className="text-gradient" style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '24px' }}>More Videos</h3>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '24px'
                    }}>
                        {relatedVideos.map((vid) => (
                            <VideoCard key={vid.id} video={vid} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

const buttonStyle = {
    padding: '12px 32px',
    background: 'var(--primary)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '16px'
};



