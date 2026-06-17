import styles from './VideoPlayer.module.css';
import { Play, Pause, Volume2, Maximize, ShieldAlert } from 'lucide-react';
import { getVideoUrl, getThumbnailUrl } from '@frontend/lib/video-utils';
import { useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';

export default function VideoPlayer({ src, poster }) {
    const [isObscured, setIsObscured] = useState(false);
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) return;

        const fullUrl = getVideoUrl(src);
        
        if (fullUrl.endsWith('.m3u8')) {
            if (Hls.isSupported()) {
                const hls = new Hls({
                    capLevelToPlayerSize: true,
                    startLevel: 0, // Start with lowest quality for instant play
                    maxBufferLength: 30,
                    maxMaxBufferLength: 60,
                    enableWorker: true,
                    lowLatencyMode: true,
                    backBufferLength: 90
                });
                hls.loadSource(fullUrl);
                hls.attachMedia(video);
                hls.on(Hls.Events.MANIFEST_PARSED, () => {
                    video.play().catch(() => {});
                });

                return () => hls.destroy();
            } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
                // Native HLS support (Safari)
                video.src = fullUrl;
            }
        } else {
            // Regular MP4 fallback
            video.src = fullUrl;
        }
    }, [src]);

    useEffect(() => {
        // Obscure video logic remains same
        const handleBlur = () => setIsObscured(true);
        const handleFocus = () => setIsObscured(false);
        const handleKeyDown = (e) => {
            if (e.key === 'PrintScreen' || (e.metaKey && e.shiftKey) || (e.ctrlKey && e.key === 's') || (e.ctrlKey && e.key === 'p')) {
                setIsObscured(true);
                setTimeout(() => setIsObscured(false), 2500);
            }
        };
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    return (
        <div 
            className={styles.playerContainer}
            onContextMenu={(e) => e.preventDefault()} 
            style={{ position: 'relative' }}
        >
            <video
                ref={videoRef}
                className={styles.video}
                poster={getThumbnailUrl(poster)}
                controls
                controlsList="nodownload"
                disablePictureInPicture
                autoPlay
                muted
                playsInline
            >
                Your browser does not support the video tag.
            </video>

            {isObscured && (
                <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'black',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    zIndex: 9999,
                    borderRadius: 'var(--radius-lg)' // Match container radius
                }}>
                    <ShieldAlert size={48} color="var(--primary)" style={{ marginBottom: '16px' }} />
                    <h3 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>Content Protected</h3>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Screen recording and screenshots are not allowed.</p>
                </div>
            )}
        </div>
    );
}
