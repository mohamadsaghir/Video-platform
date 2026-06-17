'use client';
import { useState, useEffect } from 'react';
import { Trash2, UserPlus, Shield, ArrowLeft, Loader2, Edit2, X, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ManageAdmins() {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [submitting, setSubmitting] = useState(false);
    
    // Edit state
    const [editingId, setEditingId] = useState(null);
    const [editData, setEditData] = useState({ username: '', newPassword: '' });
    const [updating, setUpdating] = useState(false);

    // Delete state
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);

    const router = useRouter();

    useEffect(() => {
        fetchAdmins();
    }, []);

    const fetchAdmins = async () => {
        try {
            const res = await fetch('/api/admin/admins');
            const data = await res.json();
            if (data.success) setAdmins(data.data);
        } catch (err) {
            console.error('Failed to fetch admins');
        } finally {
            setLoading(false);
        }
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch('/api/admin/admins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const result = await res.json();
            if (result.success) {
                setFormData({ username: '', password: '' });
                fetchAdmins();
                alert('Admin added successfully!');
            } else {
                alert(result.error || 'Failed to add admin');
            }
        } catch (err) {
            alert('Error adding admin');
        } finally {
            setSubmitting(false);
        }
    };

    const startEditing = (admin) => {
        setEditingId(admin.id);
        setEditData({ username: admin.username, newPassword: '' });
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditData({ username: '', newPassword: '' });
    };

    const handleUpdate = async (id) => {
        setUpdating(true);
        try {
            const res = await fetch('/api/admin/admins', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, ...editData })
            });
            const result = await res.json();
            if (result.success) {
                setEditingId(null);
                fetchAdmins();
            } else {
                alert(result.error || 'Update failed');
            }
        } catch (err) {
            alert('Error updating admin');
        } finally {
            setUpdating(false);
        }
    };

    const handleDelete = async (id) => {
        setConfirmDeleteId(null);
        try {
            const res = await fetch(`/api/admin/admins?id=${id}`, { method: 'DELETE' });
            const result = await res.json();
            if (result.success) {
                setAdmins(admins.filter(a => a.id !== id));
            } else {
                alert(result.error || 'Failed to delete');
            }
        } catch (err) {
            alert('Error deleting admin');
        }
    };

    return (
        <div style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto', color: 'var(--foreground)' }}>
            <button 
                onClick={() => router.push('/admin/dashboard')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '30px' }}
            >
                <ArrowLeft size={18} /> Back to Control Center
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <h1 className="text-gradient" style={{ fontSize: '32px', fontWeight: 'bold' }}>Admin Team</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'rgba(255,165,0,0.1)', border: '1px solid orange', borderRadius: '12px', color: 'orange', fontSize: '14px' }}>
                    <Shield size={16} /> Restricted Area
                </div>
            </div>

            <div className="admin-grid admin-grid-admins">
                
                {/* Admin List */}
                <div className="glass table-responsive" style={{ borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                            <tr>
                                <th style={thStyle}>Username</th>
                                <th style={thStyle}>Joined</th>
                                <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {admins.map((admin) => (
                                <tr key={admin.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: editingId === admin.id ? 'rgba(var(--primary-rgb), 0.05)' : 'transparent' }}>
                                    <td style={tdStyle}>
                                        {editingId === admin.id ? (
                                            <input 
                                                style={inlineInputStyle}
                                                value={editData.username}
                                                onChange={e => setEditData({...editData, username: e.target.value})}
                                                placeholder="Username"
                                            />
                                        ) : (
                                            <div style={{ fontWeight: '600' }}>{admin.username}</div>
                                        )}
                                    </td>
                                    <td style={tdStyle}>
                                        {editingId === admin.id ? (
                                            <input 
                                                style={inlineInputStyle}
                                                type="password"
                                                value={editData.newPassword}
                                                onChange={e => setEditData({...editData, newPassword: e.target.value})}
                                                placeholder="New Password (optional)"
                                            />
                                        ) : (
                                            <div style={{ fontSize: '13px', opacity: 0.5 }}>{new Date(admin.createdAt).toLocaleDateString()}</div>
                                        )}
                                    </td>
                                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                            {editingId === admin.id ? (
                                                <>
                                                    <button 
                                                        onClick={() => handleUpdate(admin.id)}
                                                        disabled={updating}
                                                        style={{ ...actionBtnStyle, background: 'rgba(0,255,100,0.1)', border: '1px solid #00ff64', color: '#00ff64' }}
                                                    >
                                                        {updating ? <Loader2 className="spin" size={14} /> : <Check size={14} />}
                                                    </button>
                                                    <button 
                                                        onClick={cancelEditing}
                                                        style={{ ...actionBtnStyle, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white' }}
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button 
                                                        onClick={() => startEditing(admin)}
                                                        style={{ ...actionBtnStyle, background: 'rgba(var(--primary-rgb), 0.1)', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                                                        title="Edit Admin"
                                                    >
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(admin.id)}
                                                        style={{ ...actionBtnStyle, background: 'rgba(255,68,68,0.1)', border: '1px solid rgba(255,68,68,0.3)', color: '#ff4444' }}
                                                        onMouseOver={e => e.currentTarget.style.background = 'rgba(255,68,68,0.2)'}
                                                        onMouseOut={e => e.currentTarget.style.background = 'rgba(255,68,68,0.1)'}
                                                        title="Delete Admin"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {loading && <tr><td colSpan="3" style={{ padding: '40px', textAlign: 'center' }}>Loading admins...</td></tr>}
                        </tbody>
                    </table>
                </div>

                {/* Add Admin Form */}
                <div className="glass" style={{ padding: '24px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <UserPlus size={18} color="var(--primary)" /> Add New Admin
                    </h2>
                    <form onSubmit={handleAddAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div>
                            <label style={{ fontSize: '12px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>Username</label>
                            <input
                                type="text"
                                required
                                value={formData.username}
                                onChange={e => setFormData({ ...formData, username: e.target.value })}
                                style={inputStyle}
                                placeholder="e.g. jdoe_admin"
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', opacity: 0.5, marginBottom: '8px', display: 'block' }}>Password</label>
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                style={inputStyle}
                                placeholder="••••••••"
                            />
                        </div>
                        <button type="submit" disabled={submitting} style={submitBtnStyle}>
                            {submitting ? <Loader2 className="spin" size={18} /> : 'Create Admin Account'}
                        </button>
                    </form>
                </div>

            </div>
        </div>
    );
}

const thStyle = { padding: '16px', fontSize: '12px', opacity: 0.5, fontWeight: '500' };
const tdStyle = { padding: '16px', verticalAlign: 'middle' };
const inputStyle = { width: '100%', padding: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none' };
const inlineInputStyle = { width: '100%', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'white', fontSize: '13px', outline: 'none' };
const submitBtnStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '14px', background: 'var(--primary)', border: 'none', borderRadius: '10px', color: 'white', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' };
const actionBtnStyle = { padding: '8px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' };
