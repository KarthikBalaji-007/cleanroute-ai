import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (sessionStorage.getItem('sessionExpired') === 'true') {
            setError('Your session expired. Please sign in again.');
            sessionStorage.removeItem('sessionExpired');
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(email, password);
            const returnTo = sessionStorage.getItem('returnTo');
            sessionStorage.removeItem('returnTo');
            navigate(returnTo && returnTo !== '/login' ? returnTo : '/');
        } catch (err) {
            setError(err.response?.data?.error || err.userMessage || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-brand">
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>♻️</div>
                    <h1>CleanRoute <span style={{ color: 'var(--accent-green)' }}>AI</span></h1>
                    <p style={{ marginTop: 'var(--space-sm)' }}>Smart Urban Waste Monitoring & Route Optimization</p>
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
                        <label className="form-label" htmlFor="login-email">Email Address</label>
                        <input
                            id="login-email"
                            type="email"
                            className="form-input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            className="form-input"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Signing in...' : '→ Sign In'}
                    </button>
                </form>

                <div className="auth-footer">
                    Don't have an account? <Link to="/register">Create one</Link>
                </div>

                <div style={{
                    marginTop: 'var(--space-lg)',
                    padding: 'var(--space-md)',
                    background: 'var(--bg-base)',
                    border: '2px dashed var(--border-color)',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono, var(--font-body))'
                }}>
                    <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>DEMO CREDENTIALS</strong><br />
                    Admin: admin@cleanroute.ai / admin123<br />
                    Operator: operator.north@cleanroute.ai / operator123<br />
                    Citizen: citizen@cleanroute.ai / citizen123
                </div>
            </div>
        </div>
    );
}
