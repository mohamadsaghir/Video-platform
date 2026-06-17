'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, FileVideo, Image as ImageIcon, CheckCircle } from 'lucide-react';

export default function UploadPage() {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [channelName, setChannelName] = useState('Admin');
    const [duration, setDuration] = useState('0:00');
    const [videoFile, setVideoFile] = useState(null);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    useEffect(() => {
        // Sync token if missing
        if (!localStorage.getItem('admin_token')) {
            console.log('[UPLOAD] Syncing token from server...');
            fetch('/api/admin/token')
                .then(res => res.json())
                .then(data => {
                    if (data.success && data.data && data.data.token) {
                        localStorage.setItem('admin_token', data.data.token);
                        console.log('[UPLOAD] Token synced successfully');
                    }
                })
                .catch(err => console.error('[UPLOAD] Token sync failed:', err));
        }
    }, []);

    useEffect(() => {
        const fetchSession = async () => {
            try {
                const res = await fetch('/api/auth/session');
                if (res.ok) {
                    const data = await res.json();
                    if (data.isLoggedIn && data.role === 'admin') {
                        setChannelName(data.user.username || data.user.name || 'Admin');
                    } else if (data.isLoggedIn) {
                        router.push('/');
                    }
                }
            } catch (err) {
                console.error('Failed to fetch session:', err);
            }
        };
        fetchSession();
    }, [router]);

    const handleVideoChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setVideoFile(file);
        const videoElement = document.createElement('video');
        videoElement.preload = 'metadata';
        videoElement.onloadedmetadata = () => {
            window.URL.revokeObjectURL(videoElement.src);
            const seconds = Math.floor(videoElement.duration);
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;
            setDuration(`${minutes}:${remainingSeconds.toString().padStart(2, '0')}`);
        };
        videoElement.src = URL.createObjectURL(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setUploadProgress(0);

        const formData = new FormData();
        formData.append('title', title);
        formData.append('description', description);
        formData.append('channelName', channelName);
        formData.append('duration', duration);
        formData.append('video', videoFile);
        if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

        const xhr = new XMLHttpRequest();
        
        // Detect if we can use direct local IP to bypass Cloudflare 100MB limit
        let uploadUrl = '/api/videos';
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            console.log('[UPLOAD] Localhost detected, using direct IP for large upload bypass');
            uploadUrl = 'http://192.168.1.19:5000/api/videos';
        }

        xhr.open('POST', uploadUrl, true);
        xhr.withCredentials = true; 
        
        // Add manual token if bypassing via direct IP
        const storedToken = localStorage.getItem('admin_token');
        if (storedToken) {
            console.log('[UPLOAD] Admin token found in localStorage, sending header');
            xhr.setRequestHeader('X-Admin-Token', storedToken);
        } else {
            console.warn('[UPLOAD] No admin token found in localStorage! Authentication may fail.');
        }

        xhr.timeout = 3600000; // 1 hour for very large files

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const percentComplete = Math.round((event.loaded / event.total) * 100);
                setUploadProgress(percentComplete);
            }
        };

        xhr.onload = () => {
            console.log('[UPLOAD] Response Status:', xhr.status);
            if (xhr.status >= 200 && xhr.status < 300) {
                setSuccess(true);
                setTimeout(() => router.push('/admin/dashboard'), 2000);
            } else {
                console.error('[UPLOAD] Failed:', xhr.status, xhr.responseText);
                alert('Upload failed: ' + xhr.statusText);
                setLoading(false);
            }
        };

        xhr.onerror = (err) => {
            console.error('[UPLOAD] XHR Error:', err);
            alert('Network error during upload.');
            setLoading(false);
        };

        xhr.ontimeout = () => {
            console.error('[UPLOAD] XHR Timeout!');
            alert('Upload timed out.');
            setLoading(false);
        };

        xhr.send(formData);
    };

    if (success) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', textAlign: 'center' }}>
                <div className="glass" style={{ padding: '60px', borderRadius: '30px' }}>
                    <CheckCircle size={80} color="#4CAF50" style={{ marginBottom: '20px' }} />
                    <h1 style={{ fontSize: '32px', fontWeight: 'bold' }}>Upload Successful!</h1>
                    <p style={{ opacity: 0.7 }}>Redirecting to dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto', color: 'white' }}>
            <button onClick={() => router.push('/admin/dashboard')} className="icon-btn" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.7 }}>
                <ArrowLeft size={20} /> Dashboard
            </button>
            <h1 className="text-gradient" style={{ fontSize: '36px', fontWeight: '800', marginBottom: '40px' }}>Upload New Video</h1>
            <form onSubmit={handleSubmit} className="glass" style={{ padding: '40px', borderRadius: '30px', display: 'flex', flexDirection: 'column', gap: '25px', border: '1px solid var(--border)' }}>
                <div style={inputGroupStyle}><label style={labelStyle}>Video Title</label><input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} placeholder="Enter catchy title" /></div>
                <div style={inputGroupStyle}><label style={labelStyle}>Description</label><textarea rows="4" value={description} onChange={(e) => setDescription(e.target.value)} style={{ ...inputStyle, resize: 'none' }} placeholder="What is this video about?" /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div style={inputGroupStyle}><label style={labelStyle}>Channel Name</label><input type="text" value={channelName} readOnly style={{ ...inputStyle, opacity: 0.6, cursor: 'not-allowed', borderStyle: 'dashed' }} /></div>
                    <div style={inputGroupStyle}><label style={labelStyle}>Duration</label><input type="text" value={duration} onChange={(e) => setDuration(e.target.value)} style={inputStyle} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div style={inputGroupStyle}>
                        <label style={labelStyle}>Video File</label>
                        <div style={fileBoxStyle}><FileVideo size={24} style={{ opacity: 0.5 }} /><input type="file" required accept="video/*" onChange={handleVideoChange} style={fileInputStyle} /><span style={{ fontSize: '12px', opacity: 0.7 }}>{videoFile ? videoFile.name : 'Choose Video'}</span></div>
                    </div>
                    <div style={inputGroupStyle}>
                        <label style={labelStyle}>Thumbnail (Optional)</label>
                        <div style={fileBoxStyle}><ImageIcon size={24} style={{ opacity: 0.5 }} /><input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files[0])} style={fileInputStyle} /><span style={{ fontSize: '12px', opacity: 0.7 }}>{thumbnailFile ? thumbnailFile.name : 'Choose Image'}</span></div>
                    </div>
                </div>
                {loading && (
                    <div style={{ marginTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}><span>Uploading Progress</span><span>{uploadProgress}%</span></div>
                        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}><div style={{ width: `${uploadProgress}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s ease' }}></div></div>
                    </div>
                )}
                <button type="submit" disabled={loading} style={submitStyle}>{loading ? (uploadProgress === 100 ? 'Processing...' : `Uploading ${uploadProgress}%`) : (<><Upload size={20} /> Publish Video</>)}</button>
            </form>
        </div>
    );
}

const inputGroupStyle = { display: 'flex', flexDirection: 'column', gap: '10px' };
const labelStyle = { fontSize: '14px', fontWeight: '600', opacity: 0.8 };
const inputStyle = { padding: '15px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '15px', color: 'white', outline: 'none', width: '100%' };
const fileBoxStyle = { height: '100px', border: '2px dashed var(--border)', borderRadius: '15px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', gap: '8px', background: 'rgba(255,255,255,0.02)' };
const fileInputStyle = { position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' };
const submitStyle = { padding: '18px', background: 'var(--primary)', border: 'none', borderRadius: '15px', color: 'white', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '10px', transition: 'all 0.3s' };
