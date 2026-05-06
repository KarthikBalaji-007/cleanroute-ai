import { useState, useEffect } from 'react';
import { binAPI } from '../services/api';
import { FiPlus, FiTrash2, FiCheck } from 'react-icons/fi';

const statusBadge = {
    normal: 'badge-green',
    warning: 'badge-yellow',
    critical: 'badge-red',
    overflow: 'badge-red'
};

export default function BinManagement() {
    const [bins, setBins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [newBin, setNewBin] = useState({ label: '', latitude: '', longitude: '', capacity: 100, zone: '' });

    useEffect(() => {
        loadBins();
    }, []);

    const loadBins = async () => {
        setError('');
        try {
            const res = await binAPI.getAll();
            setBins(res.data.data || []);
        } catch (err) {
            console.error('Failed to load bins:', err);
            setError(err.response?.data?.error || 'Failed to load bins.');
        } finally {
            setLoading(false);
        }
    };

    const handleAddBin = async (e) => {
        e.preventDefault();
        try {
            await binAPI.create({
                ...newBin,
                latitude: parseFloat(newBin.latitude),
                longitude: parseFloat(newBin.longitude)
            });
            setNewBin({ label: '', latitude: '', longitude: '', capacity: 100, zone: '' });
            setShowAdd(false);
            loadBins();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to add bin');
        }
    };

    const handleCollect = async (id) => {
        try {
            await binAPI.collect(id);
            loadBins();
        } catch (err) {
            console.error('Failed to collect bin:', err);
            setError(err.response?.data?.error || 'Failed to mark bin as collected.');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this bin?')) return;
        try {
            await binAPI.delete(id);
            loadBins();
        } catch (err) {
            console.error('Failed to delete bin:', err);
            setError(err.response?.data?.error || 'Failed to delete bin.');
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>🗑️ Bin Management</h1>
                    <p>Manage and monitor all waste bins</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
                    <FiPlus /> {showAdd ? 'Cancel' : 'Add Bin'}
                </button>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {/* Add Bin Form */}
            {showAdd && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>New Bin</h3>
                    <form onSubmit={handleAddBin} style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 140 }}>
                            <label className="form-label">Label</label>
                            <input className="form-input" placeholder="BIN-XX-001" value={newBin.label} onChange={(e) => setNewBin({ ...newBin, label: e.target.value })} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 120 }}>
                            <label className="form-label">Latitude</label>
                            <input className="form-input" type="number" step="any" value={newBin.latitude} onChange={(e) => setNewBin({ ...newBin, latitude: e.target.value })} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 120 }}>
                            <label className="form-label">Longitude</label>
                            <input className="form-input" type="number" step="any" value={newBin.longitude} onChange={(e) => setNewBin({ ...newBin, longitude: e.target.value })} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0, width: 100 }}>
                            <label className="form-label">Capacity</label>
                            <input className="form-input" type="number" value={newBin.capacity} onChange={(e) => setNewBin({ ...newBin, capacity: parseInt(e.target.value) })} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 140 }}>
                            <label className="form-label">Zone</label>
                            <input className="form-input" placeholder="North Zone" value={newBin.zone} onChange={(e) => setNewBin({ ...newBin, zone: e.target.value })} />
                        </div>
                        <button type="submit" className="btn btn-primary">Create</button>
                    </form>
                </div>
            )}

            {/* Bins Table */}
            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Label</th>
                            <th>Zone</th>
                            <th>Fill Level</th>
                            <th>Status</th>
                            <th>Capacity</th>
                            <th>Last Collected</th>
                            <th>Priority</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bins.map((bin) => {
                            const fillLevel = Number(bin.currentFillLevel ?? bin.fill_level ?? 0);
                            return (
                            <tr key={bin._id}>
                                <td><strong style={{ fontFamily: 'var(--font-display)' }}>{bin.label || 'Unlabeled Bin'}</strong></td>
                                <td>{bin.zone || 'Default Zone'}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                                        <div style={{
                                            width: 60,
                                            height: 8,
                                            background: 'var(--bg-base)',
                                            border: '2px solid var(--border-color)',
                                            overflow: 'hidden'
                                        }}>
                                            <div style={{
                                                width: `${Math.min(fillLevel, 100)}%`,
                                                height: '100%',
                                                background: fillLevel >= 90 ? 'var(--danger)' : fillLevel >= 80 ? 'var(--warning)' : 'var(--success)',
                                                transition: 'width .3s'
                                            }} />
                                        </div>
                                        <span style={{ fontSize: '0.8rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                                            {Math.round(fillLevel)}%
                                        </span>
                                    </div>
                                </td>
                                <td><span className={`badge ${statusBadge[bin.status] || 'badge-green'}`}>{bin.status || 'normal'}</span></td>
                                <td>{bin.capacity}L</td>
                                <td>{bin.lastCollected || bin.last_collected ? new Date(bin.lastCollected || bin.last_collected).toLocaleDateString() : '-'}</td>
                                <td><strong>{bin.priorityScore || '-'}</strong></td>
                                <td>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button className="btn btn-secondary btn-sm" onClick={() => handleCollect(bin._id)} title="Mark as collected">
                                            <FiCheck />
                                        </button>
                                        <button className="btn btn-sm" style={{ background: 'var(--danger)', color: 'white', boxShadow: 'var(--shadow-sm)' }} onClick={() => handleDelete(bin._id)} title="Delete">
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );})}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
