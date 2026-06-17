'use client';
import { useState, useEffect } from 'react';
import { Search, Trash2, Edit, ExternalLink, LogOut, Users, Play, Eye, Bell, Send, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getThumbnailUrl } from '@frontend/lib/video-utils';

export default function AdminDashboard() {
    const [videos, setVideos] = useState([]);
    const [stats, setStats] = useState({ users: 0, videos: 0, activeSubscriptions: 0, totalViews: 0, pageViews: 0 });
    const [loading, setLoading] = useState(true);
    const [notifData, setNotifData] = useState({ title: '', message: '' });
    const [sendingNotif, setSendingNotif] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();

    useEffect(() => {
        setMounted(true);
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [vRes, sRes] = await Promise.all([
                fetch('/api/videos'),
                fetch('/api/admin/stats')
            ]);
            
            const vResult = await vRes.json();
            const sResult = await sRes.json();

            // vResult.data is the array
            if (vResult.success && Array.isArray(vResult.data)) {
                setVideos(vResult.data);
            }
            if (sResult.success) {
                setStats(sResult.data);
            }
        } catch (err) {
            console.error('Failed to fetch data', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this video?')) return;
        try {
            const res = await fetch(`/api/videos/${id}`, { method: 'DELETE' });
            if (res.ok) {
                fetchData(); // Refresh everything
            }
        } catch (err) {
            alert('Error deleting video');
        }
    };

    const handleSendNotification = async (e) => {
        e.preventDefault();
        if (!notifData.title || !notifData.message) return;
        setSendingNotif(true);
        try {
            const res = await fetch('/api/admin/broadcast', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(notifData)
            });
            if (res.ok) {
                alert('Notification broadcasted successfully!');
                setNotifData({ title: '', message: '' });
                fetchData(); // Refresh stats (notification count)
            }
        } catch (err) {
            alert('Failed to send notification');
        } finally {
            setSendingNotif(false);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
        } catch (err) {
            console.error('Logout failed', err);
        }
        router.push('/admin/login');
    };

    if (!mounted) return null;

    return (
        <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto', background: 'var(--background)', minHeight: '100vh', color: 'var(--foreground)' }}>
            
            {/* Header Section */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', flexWrap: 'wrap', gap: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                    <h1 className="text-gradient" style={{ fontSize: 'clamp(24px, 5vw, 32px)', fontWeight: 'bold' }}>Admin Control</h1>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => router.push('/admin/upload')} style={primaryBtnStyle}>+ Upload</button>
                        <button onClick={() => router.push('/admin/users')} style={secondaryBtnStyle}>Users</button>
                        <button onClick={() => router.push('/admin/admins')} style={secondaryBtnStyle}>Admin Team</button>
                    </div>
                </div>
                <button onClick={handleLogout} style={logoutBtnStyle}><LogOut size={16} /> Logout</button>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '40px' }}>
                <StatsCard icon={<Users color="#4facfe" />} label="Total Users" value={stats.users} />
                <StatsCard icon={<CheckCircle color="#00f2fe" />} label="Active Plans" value={stats.activeSubscriptions} />
                <StatsCard icon={<Play color="#f093fb" />} label="Total Videos" value={stats.videos} />
                <StatsCard icon={<Eye color="#f5576c" />} label="Total Views" value={stats.pageViews} />
            </div>

            {/* Manage Videos Header with Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '20px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                    <Play size={18} color="var(--primary)" /> Manage Videos
                </h2>
                <div style={{ position: 'relative', width: '300px' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }} />
                    <input 
                        type="text" 
                        placeholder="Search by title or publisher..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ ...inputStyle, paddingLeft: '40px' }} 
                    />
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '40px', alignItems: 'start' }}>
                
                <div style={{ minWidth: '0' }}>
                    <div className="glass" style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--border)', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '500px' }}>
                            <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                                <tr>
                                    <th style={thStyle}>Preview</th>
                                    <th style={thStyle}>Details</th>
                                    <th style={thStyle}>Publisher</th>
                                    <th style={thStyle}>Date</th>
                                    <th style={{ ...thStyle, textAlign: 'right' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {videos.filter(v => 
                                    v.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                    (v.channelName && v.channelName.toLowerCase().includes(searchQuery.toLowerCase()))
                                ).length > 0 ? videos.filter(v => 
                                    v.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                    (v.channelName && v.channelName.toLowerCase().includes(searchQuery.toLowerCase()))
                                ).map((video) => (
                                    <tr key={video.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={tdStyle}>
                                            <div style={{ width: '60px', height: '34px', borderRadius: '4px', overflow: 'hidden', background: 'rgba(255,255,255,0.1)' }}>
                                                <img 
                                                    src={getThumbnailUrl(video.thumbnail)} 
                                                    onError={(e) => { e.target.onerror = null; e.target.src = "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&q=80"; }}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                                    alt="" 
                                                />
                                            </div>
                                        </td>
                                        <td style={tdStyle}>
                                            <div style={{ fontWeight: '600', fontSize: '14px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{video.title}</div>
                                            <div style={{ fontSize: '11px', color: 'var(--primary)' }}>{video.views} Views • {video.duration || '0:00'}</div>
                                        </td>
                                        <td style={tdStyle}>
                                            <div style={{ fontSize: '13px', fontWeight: '500' }}>{video.channelName || 'Admin'}</div>
                                        </td>
                                        <td style={tdStyle}>
                                            <div style={{ fontSize: '12px', opacity: 0.5 }}>{new Date(video.createdAt).toLocaleDateString()}</div>
                                        </td>
                                        <td style={{ ...tdStyle, textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                <button onClick={() => window.open(`/watch/${video.id}`, '_blank')} className="btn-small"><ExternalLink size={14} /></button>
                                                <button onClick={() => router.push(`/admin/videos/edit/${video.id}`)} className="btn-small"><Edit size={14} /></button>
                                                <button onClick={() => handleDelete(video.id)} className="btn-small" style={{ color: '#ff4444' }}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="5" style={{ padding: '40px', textAlign: 'center', opacity: 0.5 }}>{loading ? 'Fetching records...' : 'No videos found.'}</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Notification Broadcast */}
                <div className="glass" style={{ padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', position: 'sticky', top: '100px' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Bell size={18} color="var(--primary)" /> Global Broadcast
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                        Send a site-wide notification to all users currently registered.
                    </p>
                    <form onSubmit={handleSendNotification} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <input
                            type="text"
                            placeholder="Notification Title"
                            required
                            value={notifData.title}
                            onChange={e => setNotifData({ ...notifData, title: e.target.value })}
                            style={inputStyle}
                        />
                        <textarea
                            placeholder="Message content..."
                            required
                            rows={4}
                            value={notifData.message}
                            onChange={e => setNotifData({ ...notifData, message: e.target.value })}
                            style={{ ...inputStyle, resize: 'none' }}
                        />
                        <button type="submit" disabled={sendingNotif} style={broadcastBtnStyle}>
                            <Send size={16} /> {sendingNotif ? 'Sending...' : 'Broadcast Message'}
                        </button>
                    </form>
                </div>

            </div>

            <style jsx>{`
                .btn-small {
                    padding: 8px;
                    background: rgba(255,255,255,0.03);
                    border: 1px solid var(--border);
                    border-radius: 8px;
                    color: white;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .btn-small:hover {
                    background: rgba(255,255,255,0.08);
                }
            `}</style>
        </div>
    );
}

function StatsCard({ icon, label, value }) {
    return (
        <div className="glass" style={{ padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>{icon}</div>
            <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{label}</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{value}</div>
            </div>
        </div>
    );
}

const primaryBtnStyle = { padding: '10px 18px', background: 'var(--primary)', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '600', cursor: 'pointer', fontSize: '14px' };
const secondaryBtnStyle = { padding: '10px 18px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '10px', color: 'white', fontWeight: '600', cursor: 'pointer', fontSize: '14px' };
const logoutBtnStyle = { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '10px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px' };
const thStyle = { padding: '16px', fontSize: '11px', opacity: 0.5, fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.05em' };
const tdStyle = { padding: '16px', verticalAlign: 'middle' };
const inputStyle = { width: '100%', padding: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none' };
const broadcastBtnStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '14px', background: 'var(--primary)', border: 'none', borderRadius: '10px', color: 'white', fontWeight: 'bold', cursor: 'pointer', marginTop: '8px' };
