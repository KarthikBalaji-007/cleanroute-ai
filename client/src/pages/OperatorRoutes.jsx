import { useEffect, useMemo, useState } from 'react';
import { routeAPI, binAPI } from '../services/api';
import { FiCheck, FiClock, FiTruck } from 'react-icons/fi';

const statusBadge = {
    planned: 'badge-blue',
    in_progress: 'badge-yellow',
    completed: 'badge-green'
};

function getStopBin(stop, binsById) {
    return stop.binId ? binsById.get(String(stop.binId)) : null;
}

export default function OperatorRoutes() {
    const [routes, setRoutes] = useState([]);
    const [bins, setBins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadRoutes();
    }, []);

    const binsById = useMemo(() => new Map(bins.map((bin) => [String(bin._id), bin])), [bins]);

    const loadRoutes = async () => {
        setError('');
        try {
            const [routesRes, binsRes] = await Promise.all([
                routeAPI.getAll(),
                binAPI.getAll()
            ]);
            setRoutes(routesRes.data.data || []);
            setBins(binsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load assigned routes:', err);
            setError(err.response?.data?.error || 'Failed to load assigned routes.');
        } finally {
            setLoading(false);
        }
    };

    const completeStop = async (routeId, order) => {
        setSaving(`${routeId}-${order}`);
        setError('');
        try {
            await routeAPI.completeStop(routeId, order);
            await loadRoutes();
        } catch (err) {
            console.error('Failed to complete stop:', err);
            setError(err.response?.data?.error || 'Failed to mark stop completed.');
        } finally {
            setSaving('');
        }
    };

    const completeRoute = async (routeId) => {
        setSaving(routeId);
        setError('');
        try {
            await routeAPI.updateStatus(routeId, 'completed');
            await loadRoutes();
        } catch (err) {
            console.error('Failed to complete route:', err);
            setError(err.response?.data?.error || 'Failed to mark route completed.');
        } finally {
            setSaving('');
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>Assigned Routes</h1>
                    <p>Ordered stops and collection progress</p>
                </div>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {routes.length === 0 ? (
                <div className="card empty-state">
                    <div className="icon">🗺️</div>
                    <p>No assigned routes are available yet.</p>
                </div>
            ) : (
                routes.map((route) => {
                    const stops = route.stops || [];
                    const completedCount = stops.filter((stop) => stop.completed).length;
                    return (
                        <div key={route._id} className="card">
                            <div className="card-header">
                                <h3 className="card-title"><FiTruck /> {route.vehicleId}</h3>
                                <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <span className={`badge ${statusBadge[route.status] || 'badge-blue'}`}>{route.status}</span>
                                    <span className="badge badge-purple">{completedCount}/{stops.length} stops</span>
                                    {route.status !== 'completed' && (
                                        <button className="btn btn-primary btn-sm" disabled={saving === route._id} onClick={() => completeRoute(route._id)}>
                                            <FiCheck /> Complete Route
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--space-lg)', color: 'var(--text-secondary)', fontSize: '.9rem', marginBottom: 'var(--space-md)', flexWrap: 'wrap' }}>
                                <span>Distance: <strong style={{ color: 'var(--text-primary)' }}>{route.totalDistance || 0} km</strong></span>
                                <span><FiClock style={{ verticalAlign: 'middle' }} /> Time: <strong style={{ color: 'var(--text-primary)' }}>{route.estimatedTime || 0} min</strong></span>
                            </div>

                            <div className="table-container" style={{ boxShadow: 'none' }}>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Stop</th>
                                            <th>Bin / Location</th>
                                            <th>Zone</th>
                                            <th>Fill</th>
                                            <th>Priority</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stops.map((stop) => {
                                            const bin = getStopBin(stop, binsById);
                                            const fill = Number(bin?.currentFillLevel ?? bin?.fill_level ?? 0);
                                            return (
                                                <tr key={`${route._id}-${stop.order}`}>
                                                    <td><strong>#{stop.order}</strong></td>
                                                    <td>{stop.label || bin?.label || 'Route stop'}</td>
                                                    <td>{bin?.zone || '-'}</td>
                                                    <td>{bin ? `${Math.round(fill)}%` : '-'}</td>
                                                    <td>{bin?.priorityScore ?? '-'}</td>
                                                    <td>
                                                        <span className={`badge ${stop.completed ? 'badge-green' : 'badge-yellow'}`}>
                                                            {stop.completed ? 'completed' : 'pending'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {!stop.completed && route.status !== 'completed' ? (
                                                            <button className="btn btn-secondary btn-sm" disabled={saving === `${route._id}-${stop.order}`} onClick={() => completeStop(route._id, stop.order)}>
                                                                <FiCheck /> Done
                                                            </button>
                                                        ) : (
                                                            <span className="text-muted">-</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}
