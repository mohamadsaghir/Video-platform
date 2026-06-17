'use client';
import { useState, useEffect } from 'react';
import { User, Lock, Save, Loader2, CheckCircle, Eye, EyeOff } from 'lucide-react';

export default function SettingsPage() {
    const [user, setUser] = useState(null);
    const [name, setName] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchSession();
    }, []);

    const fetchSession = async () => {
        try {
            const res = await fetch('/api/auth/session', { credentials: 'include' });
            const data = await res.json();
            if (data.isLoggedIn && data.role === 'user') {
                setUser(data.user);
                setName(data.user.name);
            }
        } catch (err) {
            console.error('Failed to fetch session');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setUpdating(true);
        setError('');
        setSuccess(false);

        try {
            const res = await fetch('/api/auth/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    name,
                    currentPassword: currentPassword || undefined,
                    newPassword: newPassword || undefined
                })
            });

            const result = await res.json();
            if (result.success) {
                setSuccess(true);
                setCurrentPassword('');
                setNewPassword('');
                setUser({ ...user, name: result.user.name });
            } else {
                setError(result.error || 'Failed to update profile');
            }
        } catch (err) {
            setError('An error occurred during update');
        } finally {
            setUpdating(false);
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
    if (!user) return <div style={{ padding: '40px', textAlign: 'center' }}>Please sign in to view settings.</div>;

    return (
        <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto', color: 'var(--foreground)' }}>
            <h1 className="text-gradient" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '10px' }}>Account Settings</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '40px' }}>
                Update your personal information and security credentials.
            </p>

            <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                <div className="glass" style={{ padding: '24px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <User size={18} color="var(--primary)" /> Profile Information
                    </h2>
                    
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ fontSize: '13px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>Email Address</label>
                        <input type="text" disabled value={user.email} style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} />
                    </div>

                    <div>
                        <label style={{ fontSize: '13px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>Full Name</label>
                        <input type="text" required value={name} onChange={e => setName(e.target.value)} style={inputStyle} placeholder="Your Name" />
                    </div>
                </div>

                <div className="glass" style={{ padding: '24px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Lock size={18} color="var(--primary)" /> Change Password
                    </h2>
                    
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ fontSize: '13px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>Current Password</label>
                        <div style={{ position: 'relative' }}>
                            <input 
                                type={showCurrentPassword ? "text" : "password"} 
                                value={currentPassword} 
                                onChange={e => setCurrentPassword(e.target.value)} 
                                style={inputStyle} 
                                placeholder="Required if changing password"
                            />
                            <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} style={eyeButtonStyle}>
                                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label style={{ fontSize: '13px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>New Password</label>
                        <div style={{ position: 'relative' }}>
                            <input 
                                type={showNewPassword ? "text" : "password"} 
                                value={newPassword} 
                                onChange={e => setNewPassword(e.target.value)} 
                                style={inputStyle} 
                                placeholder="At least 6 characters"
                            />
                            <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} style={eyeButtonStyle}>
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>
                </div>

                {error && <div style={errorStyle}>{error}</div>}
                {success && <div style={successStyle}><CheckCircle size={16} /> Profile updated successfully!</div>}

                <button type="submit" disabled={updating} style={submitBtnStyle}>
                    {updating ? <Loader2 className="spin" size={20} /> : <><Save size={20} /> Save Changes</>}
                </button>
            </form>
        </div>
    );
}

const inputStyle = { width: '100%', padding: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '10px', color: 'white', fontSize: '15px', outline: 'none' };
const eyeButtonStyle = { position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer' };
const submitBtnStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '16px', background: 'var(--primary)', border: 'none', borderRadius: '12px', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px', marginTop: '10px' };
const errorStyle = { padding: '12px', background: 'rgba(255,68,68,0.1)', border: '1px solid #ff4444', borderRadius: '10px', color: '#ff4444', fontSize: '14px' };
const successStyle = { padding: '12px', background: 'rgba(0,255,100,0.1)', border: '1px solid #00ff64', borderRadius: '10px', color: '#00ff64', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' };
