'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Trash2, ArrowLeft, Mail, User as UserIcon, Lock, Clock, Key, CreditCard } from 'lucide-react';

const PLANS = [
    { months: 1, label: '1M' },
    { months: 2, label: '2M' },
    { months: 6, label: '6M' },
    { months: 12, label: '12M' },
];

export default function UserManagementPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createLoading, setCreateLoading] = useState(false);
    const [rechargeLoading, setRechargeLoading] = useState(null);
    const [formData, setFormData] = useState({ name: '', email: '', password: '', planMonths: null });
    const [error, setError] = useState('');
    const router = useRouter();

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/admin/users');
            const result = await res.json();
            if (result.success) {
                setUsers(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            console.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setCreateLoading(true);
        setError('');

        try {
            const res = await fetch('/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const result = await res.json();

            if (result.success) {
                setUsers(prev => [result.data, ...prev]);
                setFormData({ name: '', email: '', password: '', planMonths: null });
                alert('Account created successfully!');
            } else {
                setError(result.error || 'Failed to create account');
            }
        } catch (err) {
            setError('Something went wrong');
        } finally {
            setCreateLoading(false);
        }
    };

    const handleDeleteUser = async (id) => {
        if (!confirm('Are you sure you want to delete this account?')) return;
        try {
            const res = await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' });
            const result = await res.json();
            if (result.success) {
                setUsers(prev => prev.filter(u => u.id !== id));
            } else {
                alert(result.error);
            }
        } catch (err) {
            alert('Error deleting user');
        }
    };

    const handleRecharge = async (userId, planMonths) => {
        setRechargeLoading(userId);
        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, planMonths }),
            });

            const result = await res.json();

            if (result.success) {
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, subscriptionExpiry: result.data.expiry } : u));
                alert(`Account recharged for ${planMonths} month(s)!`);
            } else {
                alert('Recharge failed: ' + result.error);
            }
        } catch (err) {
            alert('Error updating subscription');
        } finally {
            setRechargeLoading(null);
        }
    };

    const handleResetPassword = async (userId) => {
        const newPassword = prompt('Enter new password for the user:');
        if (!newPassword || newPassword.length < 6) {
            if (newPassword) alert('Password must be at least 6 characters.');
            return;
        }

        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, newPassword }),
            });

            const result = await res.json();

            if (result.success) {
                alert('Password changed successfully!');
            } else {
                alert('Reset failed: ' + result.error);
            }
        } catch (err) {
            alert('Error changing password');
        }
    };

    const getStatus = (expiry) => {
        if (!expiry) return { label: 'No Active Plan', color: '#ff4444' };
        const isExpired = new Date(expiry) < new Date();
        return isExpired ? { label: 'Expired', color: '#ff4444' } : { label: 'Active Plan', color: '#4CAF50' };
    };

    return (
        <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto', color: 'white', minHeight: '100vh', direction: 'ltr' }}>
            <button onClick={() => router.push('/admin/dashboard')} className="icon-btn" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.7 }}>
                <ArrowLeft size={20} /> Back to Dashboard
            </button>

            <h1 className="text-gradient" style={{ fontSize: '32px', fontWeight: '800', marginBottom: '40px' }}>User & Subscription Management</h1>

            <div className="admin-grid admin-grid-users">

                {/* Form Section */}
                <div className="glass" style={{ padding: '30px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <h2 style={{ fontSize: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <UserPlus size={22} color="var(--primary)" /> New Account
                    </h2>
                    {error && <div style={{ color: '#ff4444', background: 'rgba(255, 68, 68, 0.1)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>{error}</div>}
                    <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={inputGroupStyle}>
                            <UserIcon size={18} style={iconStyle} />
                            <input type="text" placeholder="Full Name" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={inputStyle} />
                        </div>
                        <div style={inputGroupStyle}>
                            <Mail size={18} style={iconStyle} />
                            <input type="email" placeholder="Email Address" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} style={inputStyle} />
                        </div>
                        <div style={inputGroupStyle}>
                            <Lock size={18} style={iconStyle} />
                            <input type="password" placeholder="Secure Password" required value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} style={inputStyle} />
                        </div>

                        <div style={{ marginTop: '10px' }}>
                            <label style={{ fontSize: '13px', display: 'block', marginBottom: '10px', opacity: 0.7 }}>Select Initial Plan (Optional)</label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {PLANS.map(p => (
                                    <button
                                        key={p.months}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, planMonths: formData.planMonths === p.months ? null : p.months })}
                                        style={{
                                            ...planBtnStyle,
                                            background: formData.planMonths === p.months ? 'var(--primary)' : 'rgba(255,255,255,0.08)',
                                            borderColor: formData.planMonths === p.months ? 'var(--primary)' : 'var(--border)'
                                        }}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button type="submit" disabled={createLoading} style={submitBtnStyle}>
                            {createLoading ? 'Processing...' : 'Create Account'}
                        </button>
                    </form>
                </div>

                {/* List Section */}
                <div className="glass table-responsive" style={{ borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border)' }}>
                            <tr>
                                <th style={headerCellStyle}>User Profile</th>
                                <th style={headerCellStyle}>Expiry Status</th>
                                <th style={headerCellStyle}>Recharge Account</th>
                                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => {
                                const status = getStatus(user.subscriptionExpiry);
                                return (
                                    <tr key={user.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={bodyCellStyle}>
                                            <div style={{ fontWeight: '600', fontSize: '15px' }}>{user.name}</div>
                                            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>{user.email}</div>
                                        </td>
                                        <td style={bodyCellStyle}>
                                            <div style={{ color: status.color, fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Clock size={14} /> {status.label}
                                            </div>
                                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>
                                                {user.subscriptionExpiry ? new Date(user.subscriptionExpiry).toLocaleDateString() : 'Never Active'}
                                            </div>
                                        </td>
                                        <td style={bodyCellStyle}>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {PLANS.map(p => (
                                                    <button key={p.months} onClick={() => handleRecharge(user.id, p.months)} disabled={rechargeLoading === user.id} style={planBtnStyle}>
                                                        {p.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </td>
                                        <td style={{ ...bodyCellStyle, textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                                <button onClick={() => handleResetPassword(user.id)} className="icon-btn" title="Change Password" style={{ color: '#ffcc00' }}>
                                                    <Key size={18} />
                                                </button>
                                                <button onClick={() => handleDeleteUser(user.id)} className="icon-btn" title="Delete User" style={{ color: '#ff4444' }}>
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {loading && <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>Loading data...</div>}
                    {!loading && users.length === 0 && <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No registered users.</div>}
                </div>

            </div>
        </div>
    );
}

const inputGroupStyle = { position: 'relative' };
const iconStyle = { position: 'absolute', left: '12px', top: '12px', color: 'rgba(255,255,255,0.3)' };
const inputStyle = { width: '100%', padding: '12px 12px 12px 40px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none' };
const submitBtnStyle = { padding: '14px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', transition: 'transform 0.2s', marginTop: '10px' };
const headerCellStyle = { padding: '20px', textAlign: 'left', fontSize: '13px', color: 'rgba(255,255,255,0.5)', fontWeight: '500' };
const bodyCellStyle = { padding: '20px', verticalAlign: 'middle' };
const planBtnStyle = { padding: '6px 12px', fontSize: '11px', background: 'rgba(255,255,255,0.08)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', transition: 'all 0.2s' };
