'use client';
import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Upload, Image as ImageIcon } from 'lucide-react';
import { getThumbnailUrl } from '@frontend/lib/video-utils';

export default function EditVideoPage({ params: paramsPromise }) {
    const params = use(paramsPromise);
    const id = params.id;
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        channelName: '',
        thumbnail: '',
        duration: ''
    });
    const [newThumbnail, setNewThumbnail] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');

    useEffect(() => {
        let isMounted = true;
        const fetchInitialData = async () => {
            try {
                // 1. Fetch Session
                const sRes = await fetch('/api/auth/session');
                let currentUserName = 'Admin';
                if (sRes.ok) {
                    const sData = await sRes.json();
                    if (sData.isLoggedIn && sData.role === 'admin') {
                        currentUserName = sData.user.username || sData.user.name || 'Admin';
                    } else if (sData.isLoggedIn) {
                        router.push('/');
                        return;
                    }
                }

                // 2. Fetch Video Data
                const vRes = await fetch(`/api/videos/${id}`);
                if (vRes.ok) {
                    const result = await vRes.json();
                    const video = result.data || result;
                    
                    if (isMounted) {
                        setFormData({
                            title: video.title || '',
                            description: video.description || '',
                            channelName: currentUserName, 
                            thumbnail: video.thumbnail || '',
                            duration: video.duration || ''
                        });
                        setPreviewUrl(getThumbnailUrl(video.thumbnail));
                    }
                } else {
                    console.error('Video fetch failed:', vRes.status);
                }
            } catch (err) {
                console.error('Fetch error:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetchInitialData();
        return () => { isMounted = false; };
    }, [id]); // Only depend on id, router is stable and doesn't need to be here

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setNewThumbnail(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            const data = new FormData();
            data.append('title', formData.title);
            data.append('description', formData.description);
            data.append('channelName', formData.channelName);
            data.append('duration', formData.duration);
            
            if (newThumbnail) {
                data.append('thumbnail', newThumbnail);
            } else {
                data.append('thumbnail', formData.thumbnail);
            }

            const res = await fetch(`/api/videos/${id}`, {
                method: 'PATCH',
                body: data,
            });

            if (res.ok) {
                router.push('/admin/dashboard');
            } else {
                alert('Failed to update video');
            }
        } catch (err) {
            alert('Error updating video');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading video details...</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <button
                onClick={() => router.back()}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px' }}
            >
                <ArrowLeft size={20} /> Back to Dashboard
            </button>

            <h1 className="text-gradient" style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px' }}>Edit Video</h1>

            <form onSubmit={handleSubmit} className="glass" style={{ padding: '24px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                    <div style={{ flex: '1', minWidth: '300px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Title</label>
                        <input
                            type="text"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                        />
                    </div>
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Video Description</label>
                    <textarea
                        rows="4"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', resize: 'none' }}
                        placeholder="Tell viewers about your video..."
                    />
                </div>

                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                    <label style={{ display: 'block', marginBottom: '12px', color: 'var(--text-secondary)', fontSize: '14px' }}>Thumbnail</label>
                    
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px', flexWrap: 'wrap' }}>
                        <div style={{ width: '180px', height: '101px', borderRadius: '8px', overflow: 'hidden', background: '#000', border: '1px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
                            {previewUrl ? (
                                <img src={previewUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Preview" />
                            ) : (
                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.2)' }}>
                                    <ImageIcon size={32} />
                                </div>
                            )}
                        </div>
                        
                        <div style={{ flex: 1 }}>
                            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                                Upload a new thumbnail or keep the current one. Recommended: 1280x720.
                            </p>
                            <label style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '8px', 
                                padding: '8px 16px', 
                                background: 'rgba(255,255,255,0.05)', 
                                borderRadius: '8px', 
                                cursor: 'pointer',
                                fontSize: '14px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                transition: 'all 0.2s'
                            }}>
                                <Upload size={16} /> Choose Image
                                <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                            </label>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Channel Name</label>
                        <input
                            type="text"
                            readOnly
                            value={formData.channelName}
                            style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', opacity: 0.7, cursor: 'not-allowed' }}
                        />
                    </div>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '14px' }}>Duration (e.g. 10:45)</label>
                        <input
                            type="text"
                            value={formData.duration}
                            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                            style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                            placeholder="0:00"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    style={{ padding: '14px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '16px', fontSize: '16px' }}
                >
                    <Save size={20} /> {saving ? 'Saving Changes...' : 'Save Changes'}
                </button>
            </form>
        </div>
    );
}
