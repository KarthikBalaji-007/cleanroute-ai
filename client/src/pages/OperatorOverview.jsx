import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { binAPI, notificationAPI, routeAPI } from '../services/api';
import { FiAlertTriangle, FiCheckCircle, FiMapPin, FiTruck } from 'react-icons/fi';

const center = [12.9716, 77.5946];

function isToday(value) {
    if (!value) return false;
    const date = new Date(value);
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

export default function OperatorOverview() {
    const [bins, setBins] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadOverview();
    }, []);

    const loadOverview = async () => {
        setError('');
        try {
            const [binsRes, routesRes, notificationsRes] = await Promise.all([
                binAPI.getAll(),
                routeAPI.getAll(),
                notificationAPI.getAll()
            ]);
            setBins(binsRes.data.data || []);
            setRoutes(routesRes.data.data || []);
            setNotifications(notificationsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load operator overview:', err);
            setError(err.response?.data?.error || 'Failed to load operations overview.');
        } finally {
            setLoading(false);
        }
    };

    const priorityBins = useMemo(
        () => bins.filter((bin) => ['critical', 'overflow'].includes(bin.status)),
        [bins]
    );
    const mapBins = useMemo(
        () => bins.filter((bin) => bin.location?.coordinates?.length === 2),
        [bins]
    );
    const activeRoute = routes.find((route) => route.status !== 'completed') || routes[0];
    const completedToday = bins.filter((bin) => Number(bin.currentFillLevel ?? bin.fill_level ?? 0) === 0 && isToday(bin.lastCollected || bin.last_collected)).length;

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>Operations Overview</h1>
                    <p>Today&apos;s collection workload and route status</p>
                </div>
                <Link to="/operator/routes" className="btn btn-primary">
                    <FiTruck /> View Routes
                </Link>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-icon blue"><FiMapPin /></div>
                    <div className="kpi-content">
                        <h3>{bins.length}</h3>
                        <p>Total Assigned Bins</p>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon red"><FiAlertTriangle /></div>
                    <div className="kpi-content">
                        <h3>{priorityBins.length}</h3>
                        <p>Critical Bins</p>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon green"><FiCheckCircle /></div>
                    <div className="kpi-content">
                        <h3>{completedToday}</h3>
                        <p>Completed Today</p>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon purple"><FiTruck /></div>
                    <div className="kpi-content">
                        <h3>{activeRoute?.status || 'none'}</h3>
                        <p>Active Route Status</p>
                    </div>
                </div>
            </div>

            <div className="grid-2">
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="map-container" style={{ minHeight: 360 }}>
                        <MapContainer center={center} zoom={11} scrollWheelZoom={false} style={{ height: 360 }}>
                            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            {mapBins.map((bin) => (
                                <CircleMarker
                                    key={bin._id}
                                    center={[bin.location.coordinates[1], bin.location.coordinates[0]]}
                                    radius={['critical', 'overflow'].includes(bin.status) ? 9 : 6}
                                    fillColor={bin.status === 'overflow' ? '#FF1744' : bin.status === 'critical' ? '#FF4081' : bin.status === 'warning' ? '#FFAB00' : '#00C853'}
                                    color="#1A1A1A"
                                    weight={2}
                                    fillOpacity={0.85}
                                >
                                    <Popup>
                                        <strong>{bin.label}</strong><br />
                                        {bin.zone}<br />
                                        Fill: {Math.round(Number(bin.currentFillLevel ?? bin.fill_level ?? 0))}%
                                    </Popup>
                                </CircleMarker>
                            ))}
                        </MapContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Latest Operator Notices</h3>
                        <Link to="/operator/notifications" className="btn btn-secondary btn-sm">Open</Link>
                    </div>
                    {notifications.length === 0 ? (
                        <div className="empty-state">
                            <div className="icon">🔔</div>
                            <p>No operator notifications yet</p>
                        </div>
                    ) : (
                        notifications.slice(0, 5).map((item) => (
                            <div key={item._id} style={{ borderBottom: '1px solid #E0E0E0', padding: 'var(--space-sm) 0' }}>
                                <strong style={{ fontFamily: 'var(--font-display)' }}>{item.type.replace('_', ' ')}</strong>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '.85rem' }}>{item.message}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
