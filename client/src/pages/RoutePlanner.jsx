import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup } from 'react-leaflet';
import { routeAPI, binAPI } from '../services/api';
import { FiTruck, FiNavigation } from 'react-icons/fi';

const ROUTE_COLORS = ['#00C853', '#7C4DFF', '#FFAB00', '#FF1744', '#FF4081', '#2979FF', '#1DE9B6'];
const CENTER = [12.9716, 77.5946];

export default function RoutePlanner() {
    const [routes, setRoutes] = useState([]);
    const [bins, setBins] = useState([]);
    const [loading, setLoading] = useState(false);
    const [planning, setPlanning] = useState(false);
    const [error, setError] = useState('');
    const [config, setConfig] = useState({
        vehicleCount: 3,
        vehicleCapacity: 500,
        priorityThreshold: 70
    });
    const visibleBins = useMemo(
        () => bins.filter((bin) => bin.location?.coordinates?.length === 2),
        [bins]
    );
    const routeLines = useMemo(
        () => routes.map((route) => ({
            ...route,
            positions: [CENTER, ...(route.stops || []).map((stop) => [stop.lat, stop.lng]), CENTER]
        })),
        [routes]
    );

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [routesRes, binsRes] = await Promise.all([
                routeAPI.getAll(),
                binAPI.getAll()
            ]);
            setRoutes(routesRes.data.data || []);
            setBins(binsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load data:', err);
            setError(err.response?.data?.error || 'Failed to load route planner data.');
        } finally {
            setLoading(false);
        }
    };

    const handlePlanRoutes = async () => {
        setPlanning(true);
        setError('');
        try {
            const res = await routeAPI.plan({
                ...config,
                depot: { lat: CENTER[0], lng: CENTER[1] }
            });
            setRoutes(res.data.data?.routes || []);
        } catch (err) {
            console.error('Route planning failed:', err);
            setError(err.response?.data?.error || 'Route planning failed.');
        } finally {
            setPlanning(false);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>🚛 Route Planner</h1>
                    <p>Generate optimized waste collection routes</p>
                </div>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {/* Config + Action */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <div style={{ display: 'flex', gap: 'var(--space-lg)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
                        <label className="form-label">Vehicles</label>
                        <input type="number" className="form-input" min={1} max={10} value={config.vehicleCount}
                            onChange={(e) => setConfig({ ...config, vehicleCount: parseInt(e.target.value) })} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
                        <label className="form-label">Capacity (L)</label>
                        <input type="number" className="form-input" min={100} max={2000} value={config.vehicleCapacity}
                            onChange={(e) => setConfig({ ...config, vehicleCapacity: parseInt(e.target.value) })} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 150 }}>
                        <label className="form-label">Priority Threshold</label>
                        <input type="number" className="form-input" min={0} max={100} value={config.priorityThreshold}
                            onChange={(e) => setConfig({ ...config, priorityThreshold: parseInt(e.target.value) })} />
                    </div>
                    <button className="btn btn-primary btn-lg" onClick={handlePlanRoutes} disabled={planning}>
                        <FiNavigation /> {planning ? 'Planning...' : 'Plan Routes'}
                    </button>
                </div>
            </div>

            <div className="grid-2">
                {/* Map */}
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="map-container">
                        <MapContainer center={CENTER} zoom={12} scrollWheelZoom={true} style={{ height: '500px' }}>
                            <TileLayer
                                attribution='&copy; OpenStreetMap'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            {/* Depot marker */}
                            <CircleMarker center={CENTER} radius={12} fillColor="#1A1A1A" color="#00C853" weight={3} fillOpacity={1}>
                                <Popup><strong>🏭 Depot (Start/End)</strong></Popup>
                            </CircleMarker>

                            {/* Bin markers */}
                            {visibleBins.map((bin) => (
                                <CircleMarker
                                    key={bin._id}
                                    center={[bin.location.coordinates[1], bin.location.coordinates[0]]}
                                    radius={6}
                                    fillColor={bin.status === 'critical' || bin.status === 'overflow' ? '#FF1744' : '#94a3b8'}
                                    color="transparent"
                                    fillOpacity={0.5}
                                />
                            ))}

                            {/* Route polylines */}
                            {routeLines.map((route, idx) => {
                                const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
                                return (
                                    <Polyline
                                        key={route._id || idx}
                                        positions={route.positions}
                                        color={color}
                                        weight={3}
                                        opacity={0.8}
                                        dashArray="8 4"
                                    />
                                );
                            })}

                            {/* Stop markers */}
                            {routes.map((route, idx) =>
                                (route.stops || []).map((stop, sIdx) => (
                                    <CircleMarker
                                        key={`${idx}-${sIdx}`}
                                        center={[stop.lat, stop.lng]}
                                        radius={8}
                                        fillColor={ROUTE_COLORS[idx % ROUTE_COLORS.length]}
                                        color="#1A1A1A"
                                        weight={2}
                                        fillOpacity={0.9}
                                    >
                                        <Popup>
                                            <strong>{route.vehicleId} — Stop #{stop.order}</strong><br />
                                            {stop.label}
                                        </Popup>
                                    </CircleMarker>
                                ))
                            )}
                        </MapContainer>
                    </div>
                </div>

                {/* Route list */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>
                        <FiTruck style={{ verticalAlign: 'middle' }} /> Planned Routes ({routes.length})
                    </h3>

                    {routes.length === 0 ? (
                        <div className="empty-state">
                            <div className="icon">🗺️</div>
                            <p>No routes planned yet. Configure and click "Plan Routes".</p>
                        </div>
                    ) : (
                        routes.map((route, idx) => (
                            <div key={route._id || idx} style={{
                                marginBottom: 'var(--space-md)',
                                border: 'var(--border)',
                                borderLeft: `6px solid ${ROUTE_COLORS[idx % ROUTE_COLORS.length]}`,
                                padding: 'var(--space-md)',
                                boxShadow: 'var(--shadow-sm)'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                    <strong style={{ fontFamily: 'var(--font-display)' }}>{route.vehicleId}</strong>
                                    <span className="badge badge-green">{(route.stops || []).length} stops</span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                    Distance: <strong style={{ color: 'var(--text-primary)' }}>{route.totalDistance} km</strong> · Est. Time: <strong style={{ color: 'var(--text-primary)' }}>{route.estimatedTime} min</strong>
                                </div>
                                <ol style={{ marginTop: 'var(--space-sm)', paddingLeft: '1.25rem', fontSize: '0.8rem' }}>
                                    {(route.stops || []).map((s, i) => (
                                        <li key={i} style={{ marginBottom: '2px', color: 'var(--text-secondary)' }}>
                                            {s.label}
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
