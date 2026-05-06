import { useEffect, useState } from 'react';
import { notificationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiBell, FiCheck } from 'react-icons/fi';

const typeBadge = {
    bin_alert: 'badge-red',
    route_planned: 'badge-blue',
    report_update: 'badge-yellow',
    system: 'badge-purple'
};

export default function OperatorNotifications() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadNotifications();
    }, []);

    const loadNotifications = async () => {
        setError('');
        try {
            const res = await notificationAPI.getAll();
            setNotifications(res.data.data || []);
        } catch (err) {
            console.error('Failed to load notifications:', err);
            setError(err.response?.data?.error || 'Failed to load notifications.');
        } finally {
            setLoading(false);
        }
    };

    const markRead = async (id) => {
        setError('');
        try {
            await notificationAPI.markRead(id);
            await loadNotifications();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to mark notification read.');
        }
    };

    const markAllRead = async () => {
        setError('');
        try {
            await notificationAPI.markAllRead();
            await loadNotifications();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to mark notifications read.');
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    const subtitle = user?.role === 'operator'
        ? 'Assignments, overflow alerts, and route updates'
        : 'Report updates, system alerts, and operational messages';

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>Notifications</h1>
                    <p>{subtitle}</p>
                </div>
                <button className="btn btn-secondary" onClick={markAllRead}>
                    <FiCheck /> Mark All Read
                </button>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {notifications.length === 0 ? (
                <div className="card empty-state">
                    <div className="icon">🔔</div>
                    <p>No notifications yet.</p>
                </div>
            ) : (
                <div className="card">
                    {notifications.map((item) => (
                        <div key={item._id} style={{
                            display: 'grid',
                            gridTemplateColumns: 'auto 1fr auto',
                            gap: 'var(--space-md)',
                            alignItems: 'center',
                            padding: 'var(--space-md) 0',
                            borderBottom: '1px solid #E0E0E0'
                        }}>
                            <div className="kpi-icon blue" style={{ width: 40, height: 40, fontSize: '1rem' }}>
                                <FiBell />
                            </div>
                            <div>
                                <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                                    <span className={`badge ${typeBadge[item.type] || 'badge-blue'}`}>{item.type.replace('_', ' ')}</span>
                                    {!item.read && <span className="badge badge-green">new</span>}
                                </div>
                                <strong style={{ fontFamily: 'var(--font-display)' }}>{item.message}</strong>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '.8rem' }}>
                                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                                </p>
                            </div>
                            {!item.read ? (
                                <button className="btn btn-secondary btn-sm" onClick={() => markRead(item._id)}>
                                    <FiCheck /> Read
                                </button>
                            ) : (
                                <span className="text-muted">Read</span>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
