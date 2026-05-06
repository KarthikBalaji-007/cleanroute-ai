import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'citizen' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await register(form.name, form.email, form.password, form.role);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    const roles = [
        { value: 'citizen', label: '👤 Citizen', desc: 'Report waste issues' },
        { value: 'admin', label: '🔑 Admin', desc: 'Manage operations' }
    ];

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-brand">
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>♻️</div>
                    <h1>Join CleanRoute <span style={{ color: 'var(--accent-green)' }}>AI</span></h1>
                    <p style={{ marginTop: 'var(--space-sm)' }}>Create your account to get started</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div style={{
                            textAlign: 'center',
                            marginBottom: 'var(--space-md)',
                            padding: 'var(--space-sm) var(--space-md)',
                            background: 'var(--danger-50)',
                            border: '2px solid var(--accent-red)',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            color: 'var(--accent-red)'
                        }}>
                            {error}
                        </div>
                    )}

                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-name">Full Name</label>
                        <input id="reg-name" name="name" type="text" className="form-input" placeholder="John Doe" value={form.name} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-email">Email Address</label>
                        <input id="reg-email" name="email" type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="reg-password">Password</label>
                        <input id="reg-password" name="password" type="password" className="form-input" placeholder="Min 6 characters" value={form.password} onChange={handleChange} required minLength={6} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">I am a</label>
                        <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
                            {roles.map(r => (
                                <button
                                    key={r.value}
                                    type="button"
                                    onClick={() => setForm({ ...form, role: r.value })}
                                    style={{
                                        flex: 1,
                                        padding: 'var(--space-md)',
                                        border: 'var(--border)',
                                        background: form.role === r.value ? 'var(--accent-green)' : 'var(--bg-card)',
                                        color: 'var(--text-primary)',
                                        cursor: 'pointer',
                                        fontFamily: 'var(--font-display)',
                                        fontWeight: 700,
                                        fontSize: '0.85rem',
                                        boxShadow: form.role === r.value ? 'var(--shadow-sm)' : 'none',
                                        transition: 'all var(--transition-fast)'
                                    }}
                                >
                                    <div style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{r.label.split(' ')[0]}</div>
                                    <div>{r.label.split(' ')[1]}</div>
                                    <div style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--text-secondary)', marginTop: '2px' }}>{r.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Creating account...' : '→ Create Account'}
                    </button>
                </form>

                <div className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </div>
            </div>
        </div>
    );
}
