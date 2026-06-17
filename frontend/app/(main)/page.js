'use client';
import { useState, useEffect } from 'react';
import VideoCard from "@frontend/components/Video/VideoCard";

export default function Home() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState({ isLoggedIn: false });

  useEffect(() => {
    async function init() {
      try {
        // Check session first
        const sessionRes = await fetch('/api/auth/session');
        const sessionData = await sessionRes.json();
        setSession(sessionData);

        // Fetch videos directly (API is public)
        const res = await fetch('/api/videos');
        const result = await res.json();
        if (result.success) {
          setVideos(result.data);
        }
      } catch (error) {
        console.error("Failed to fetch data", error);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', marginTop: '40px', color: 'var(--text-secondary)' }}>
        Loading...
      </div>
    );
  }

  return (
    <div style={{ padding: '24px 16px' }}>
      <h2 className="text-gradient" style={{ marginBottom: '24px', fontSize: '24px', fontWeight: 'bold' }}>Recommended</h2>

      {videos.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: '40px' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>No videos found.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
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

