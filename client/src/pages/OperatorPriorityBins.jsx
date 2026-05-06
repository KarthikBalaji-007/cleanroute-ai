import { useEffect, useState } from 'react';
import { binAPI } from '../services/api';
import { FiCheck, FiRefreshCw } from 'react-icons/fi';

const statusBadge = {
    warning: 'badge-yellow',
    critical: 'badge-red',
    overflow: 'badge-red'
};

export default function OperatorPriorityBins() {
    const [bins, setBins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadBins();
    }, []);

    const loadBins = async () => {
        setError('');
        try {
            const res = await binAPI.getAll();
            setBins((res.data.data || []).filter((bin) => ['warning', 'critical', 'overflow'].includes(bin.status)));
        } catch (err) {
            console.error('Failed to load priority bins:', err);
            setError(err.response?.data?.error || 'Failed to load priority bins.');
        } finally {
            setLoading(false);
        }
    };

    const markCollected = async (id) => {
        setSaving(id);
        setError('');
        try {
            await binAPI.collect(id);
            await loadBins();
        } catch (err) {
            console.error('Failed to collect bin:', err);
            setError(err.response?.data?.error || 'Failed to mark bin collected.');
        } finally {
            setSaving('');
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>Priority Bins</h1>
                    <p>Critical, overflow, and warning bins requiring collection</p>
                </div>
                <button className="btn btn-secondary" onClick={loadBins}>
                    <FiRefreshCw /> Refresh
                </button>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {bins.length === 0 ? (
                <div className="card empty-state">
                    <div className="icon">✅</div>
                    <p>No priority bins need collection right now.</p>
                </div>
            ) : (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Bin</th>
                                <th>Zone</th>
                                <th>Fill Level</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Last Collected</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bins.map((bin) => {
                                const fill = Number(bin.currentFillLevel ?? bin.fill_level ?? 0);
                                return (
                                    <tr key={bin._id}>
                                        <td><strong style={{ fontFamily: 'var(--font-display)' }}>{bin.label || 'Unlabeled Bin'}</strong></td>
                                        <td>{bin.zone || 'Default Zone'}</td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                                                <div style={{ width: 80, height: 10, background: 'var(--bg-base)', border: '2px solid var(--border-color)', overflow: 'hidden' }}>
                                                    <div style={{ width: `${Math.min(fill, 100)}%`, height: '100%', background: fill >= 90 ? 'var(--danger)' : 'var(--warning)' }} />
                                                </div>
                                                <strong>{Math.round(fill)}%</strong>
                                            </div>
                                        </td>
                                        <td><span className={`badge ${statusBadge[bin.status] || 'badge-yellow'}`}>{bin.status}</span></td>
                                        <td><strong>{bin.priorityScore ?? '-'}</strong></td>
                                        <td>{bin.lastCollected || bin.last_collected ? new Date(bin.lastCollected || bin.last_collected).toLocaleString() : '-'}</td>
                                        <td>
                                            <button className="btn btn-primary btn-sm" disabled={saving === bin._id} onClick={() => markCollected(bin._id)}>
                                                <FiCheck /> Mark Collected
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
