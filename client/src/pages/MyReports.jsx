import { useState, useEffect } from 'react';
import { reportAPI, getUploadUrl } from '../services/api';
import { Link } from 'react-router-dom';

const statusConfig = {
    submitted: { color: '#2979FF', label: 'Submitted', icon: '📩' },
    verified: { color: '#FF8A00', label: 'Verified', icon: '✔️' },
    in_progress: { color: '#FFAB00', label: 'In Progress', icon: '🔄' },
    resolved: { color: '#00C853', label: 'Resolved', icon: '✅' }
};

const categoryConfig = {
    overflow: { badge: 'badge-red', icon: '🗑️', label: 'Overflowing Bin' },
    illegal_dump: { badge: 'badge-yellow', icon: '🚫', label: 'Illegal Dump' },
    damage: { badge: 'badge-blue', icon: '🔧', label: 'Damaged Bin' },
    other: { badge: 'badge-purple', icon: '❓', label: 'Other Issue' }
};

function ReportImage({ image, description, onOpen }) {
    const [failed, setFailed] = useState(false);

    if (!image || failed) {
        return (
            <div style={{
                width: 112,
                height: 86,
                border: '2px dashed var(--border-color)',
                background: 'var(--bg-base)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.72rem',
                fontWeight: 700,
                textAlign: 'center',
                flexShrink: 0
            }}>
                No image
            </div>
        );
    }

    const src = getUploadUrl(image);

    return (
        <button
            type="button"
            onClick={() => onOpen(src)}
            title="Open image"
            style={{
                width: 112,
                height: 86,
                padding: 0,
                border: 'var(--border)',
                background: 'var(--bg-base)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
                overflow: 'hidden',
                flexShrink: 0
            }}
        >
            <img
                src={src}
                alt={description ? `Report photo: ${description}` : 'Report photo'}
                onError={() => setFailed(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
        </button>
    );
}

export default function MyReports() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [openImage, setOpenImage] = useState('');

    useEffect(() => {
        loadReports();
    }, []);

    const loadReports = async () => {
        setError('');
        setLoading(true);
        try {
            const res = await reportAPI.getMine();
            setReports(res.data.data || []);
        } catch (err) {
            console.error('Failed to load reports:', err);
            setError(err.response?.data?.error || 'Could not load your reports right now.');
        } finally {
            setLoading(false);
        }
    };

    const filteredReports = statusFilter === 'all'
        ? reports
        : reports.filter((report) => report.status === statusFilter);

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>📋 My Reports</h1>
                    <p>Track the status of your waste reports</p>
                </div>
                <Link to="/report" className="btn btn-primary">+ New Report</Link>
            </div>

            {error && (
                <div className="card" style={{
                    marginBottom: 'var(--space-lg)',
                    borderColor: 'var(--accent-red)',
                    background: 'var(--danger-50)',
                    color: 'var(--accent-red)',
                    fontWeight: 700
                }}>
                    {error}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadReports} style={{ marginLeft: 'var(--space-md)' }}>
                        Retry
                    </button>
                </div>
            )}

            {!error && reports.length > 0 && (
                <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', marginBottom: 'var(--space-lg)' }}>
                    {['all', 'submitted', 'verified', 'in_progress', 'resolved'].map((status) => {
                        const active = statusFilter === status;
                        const config = statusConfig[status];
                        return (
                            <button
                                key={status}
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setStatusFilter(status)}
                                style={{
                                    background: active ? (config?.color || 'var(--text-primary)') : 'var(--bg-card)',
                                    color: active ? '#fff' : 'var(--text-primary)',
                                    borderColor: active ? (config?.color || 'var(--text-primary)') : 'var(--border-color)'
                                }}
                            >
                                {status === 'all' ? 'All Reports' : config.label}
                            </button>
                        );
                    })}
                </div>
            )}

            {!error && reports.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="icon">📭</div>
                        <p>You haven't submitted any reports yet.</p>
                        <Link to="/report" className="btn btn-primary" style={{ marginTop: 'var(--space-lg)' }}>
                            Create Your First Report
                        </Link>
                    </div>
                </div>
            ) : !error && filteredReports.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <p>No reports match this status.</p>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: 'var(--space-md)' }}>
                    {filteredReports.map((r) => {
                        const status = statusConfig[r.status] || statusConfig.submitted;
                        const cat = categoryConfig[r.category] || categoryConfig.other;
                        const createdAt = r.createdAt
                            ? new Date(r.createdAt).toLocaleString(undefined, {
                                dateStyle: 'medium',
                                timeStyle: 'short'
                            })
                            : 'Unknown date';
                        const primaryImage = Array.isArray(r.images) ? r.images[0] : null;

                        return (
                            <div
                                key={r._id}
                                className="card"
                                style={{
                                    padding: 0,
                                    display: 'flex',
                                    overflow: 'hidden',
                                    transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)'
                                }}
                            >
                                <div style={{ width: 6, background: status.color, flexShrink: 0 }} />
                                <div style={{
                                    flex: 1,
                                    padding: 'var(--space-lg)',
                                    display: 'flex',
                                    gap: 'var(--space-lg)',
                                    alignItems: 'center',
                                    flexWrap: 'wrap'
                                }}>
                                    <ReportImage image={primaryImage} description={r.description} onOpen={setOpenImage} />

                                    <div style={{ flex: 1, minWidth: 220 }}>
                                        <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center', marginBottom: 'var(--space-sm)', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '1.2rem' }}>{cat.icon}</span>
                                            <span className={`badge ${cat.badge}`}>
                                                {cat.label}
                                            </span>
                                            <span className="badge" style={{ background: status.color, color: '#fff' }}>
                                                {status.icon} {status.label}
                                            </span>
                                            {Array.isArray(r.images) && r.images.length > 1 && (
                                                <span className="badge badge-blue">+{r.images.length - 1} more</span>
                                            )}
                                        </div>
                                        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', maxWidth: 620, lineHeight: 1.5 }}>
                                            {r.description || 'No description provided'}
                                        </p>
                                    </div>

                                    <div style={{ minWidth: 150, textAlign: 'right', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                        <div>Submitted</div>
                                        <strong style={{ color: 'var(--text-primary)' }}>{createdAt}</strong>
                                        {r.resolvedAt && (
                                            <div style={{ marginTop: 'var(--space-xs)' }}>
                                                Resolved<br />
                                                <strong style={{ color: 'var(--accent-green)' }}>
                                                    {new Date(r.resolvedAt).toLocaleDateString()}
                                                </strong>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {openImage && (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => setOpenImage('')}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1000,
                        background: 'rgba(0, 0, 0, 0.72)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 'var(--space-lg)'
                    }}
                >
                    <img
                        src={openImage}
                        alt="Enlarged report"
                        style={{
                            maxWidth: 'min(900px, 96vw)',
                            maxHeight: '88vh',
                            objectFit: 'contain',
                            border: 'var(--border)',
                            background: 'var(--bg-card)'
                        }}
                    />
                </div>
            )}
        </div>
    );
}
