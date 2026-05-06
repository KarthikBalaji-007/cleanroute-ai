import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI, reportAPI } from '../services/api';
import { FiAlertTriangle, FiFileText, FiTruck, FiActivity, FiTrash2, FiCheckCircle, FiClock, FiAlertCircle } from 'react-icons/fi';

const statusBadge = {
    submitted: 'badge-blue',
    verified: 'badge-yellow',
    in_progress: 'badge-yellow',
    resolved: 'badge-green'
};

export default function AdminDashboard() {
    const [summary, setSummary] = useState(null);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        setError('');
        try {
            const [summaryRes, reportsRes] = await Promise.all([
                analyticsAPI.getSummary(),
                reportAPI.getAll({ limit: 10 })
            ]);
            setSummary(summaryRes.data.data);
            setReports(reportsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load dashboard:', err);
            setError(err.response?.data?.error || 'Failed to load admin dashboard data.');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (reportId, newStatus) => {
        try {
            await reportAPI.updateStatus(reportId, newStatus);
            loadDashboard();
        } catch (err) {
            console.error('Failed to update status:', err);
            setError(err.response?.data?.error || 'Failed to update report status.');
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>📊 Admin Dashboard</h1>
                    <p>Overview of waste management operations</p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                    <Link to="/routes" className="btn btn-primary">
                        <FiTruck /> Plan Routes
                    </Link>
                </div>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {/* KPI Cards */}
            {summary && (
                <div className="kpi-grid">
                    <div className="kpi-card">
                        <div className="kpi-icon red"><FiAlertTriangle /></div>
                        <div className="kpi-content">
                            <h3>{summary.criticalBins}</h3>
                            <p>Critical Bins</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon yellow"><FiAlertCircle /></div>
                        <div className="kpi-content">
                            <h3>{summary.warningBins}</h3>
                            <p>Warning Bins</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon blue"><FiFileText /></div>
                        <div className="kpi-content">
                            <h3>{summary.openReports}</h3>
                            <p>Open Reports</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon green"><FiCheckCircle /></div>
                        <div className="kpi-content">
                            <h3>{summary.resolvedReports}</h3>
                            <p>Resolved</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon purple"><FiTruck /></div>
                        <div className="kpi-content">
                            <h3>{summary.routesToday}</h3>
                            <p>Routes Today</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon green"><FiActivity /></div>
                        <div className="kpi-content">
                            <h3>{summary.avgFillLevel}%</h3>
                            <p>Avg Fill Level</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon blue"><FiTrash2 /></div>
                        <div className="kpi-content">
                            <h3>{summary.totalBins}</h3>
                            <p>Total Bins</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon yellow"><FiClock /></div>
                        <div className="kpi-content">
                            <h3>{summary.totalReports}</h3>
                            <p>Total Reports</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Recent Reports */}
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">📋 Recent Reports</h3>
                    <Link to="/map" className="btn btn-secondary btn-sm">View on Map</Link>
                </div>

                {reports.length === 0 ? (
                    <div className="empty-state">
                        <div className="icon">📭</div>
                        <p>No reports yet</p>
                    </div>
                ) : (
                    <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th>Description</th>
                                    <th>Reporter</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reports.map((r) => (
                                    <tr key={r._id}>
                                        <td>
                                            <span className={`badge ${r.category === 'overflow' ? 'badge-red' : r.category === 'illegal_dump' ? 'badge-yellow' : 'badge-blue'}`}>
                                                {r.category.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {r.description || '-'}
                                        </td>
                                        <td>{r.userId?.name || 'Unknown'}</td>
                                        <td>
                                            <span className={`badge ${statusBadge[r.status]}`}>{r.status}</span>
                                        </td>
                                        <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            {r.status !== 'resolved' && (
                                                <select
                                                    className="form-select"
                                                    style={{ padding: '4px 8px', fontSize: '0.75rem', width: 'auto', minWidth: 120 }}
                                                    value={r.status}
                                                    onChange={(e) => handleStatusUpdate(r._id, e.target.value)}
                                                >
                                                    <option value="submitted">Submitted</option>
                                                    <option value="verified">Verified</option>
                                                    <option value="in_progress">In Progress</option>
                                                    <option value="resolved">Resolved</option>
                                                </select>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
