'use client';
import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';

export default function RegisterPage() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--background)', padding: '20px' }}>
            <div className="glass" style={{ width: '100%', maxWidth: '440px', padding: '48px', borderRadius: '24px', textAlign: 'center' }}>
                <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'center' }}>
                    <div style={{ padding: '20px', background: 'rgba(255, 68, 68, 0.1)', borderRadius: '50%', color: '#ff4444' }}>
                        <Lock size={48} />
                    </div>
                </div>

                <h1 className="text-gradient" style={{ fontSize: '28px', fontWeight: '800', marginBottom: '16px' }}>Registration Restricted</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.6', marginBottom: '32px' }}>
                    Public registration is currently disabled. Please contact an administrator to create an account for you.
                </p>

                <Link href="/login" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '14px',
                    background: 'var(--primary)',
                    color: 'white',
                    borderRadius: '12px',
                    fontWeight: '700',
                    textDecoration: 'none'
                }}>
                    <ArrowLeft size={20} /> Go to Login
                </Link>
            </div>
        </div>
    );
}
