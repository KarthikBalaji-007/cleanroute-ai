import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { binAPI, reportAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const statusColor = {
    normal: '#00C853',
    warning: '#FFAB00',
    critical: '#FF1744',
    overflow: '#D50000'
};

const categoryLabel = {
    overflow: 'Overflow',
    illegal_dump: 'Illegal Dump',
    damage: 'Damage',
    other: 'Other'
};

function ChangeView({ center }) {
    const map = useMap();
    useEffect(() => { map.setView(center, 13); }, [center]);
    return null;
}

export default function CitizenHome() {
    const { isAdmin } = useAuth();
    const [bins, setBins] = useState([]);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const center = [12.9716, 77.5946];

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [binsRes, reportsRes] = await Promise.all([
                binAPI.getAll(),
                isAdmin ? reportAPI.getAll() : reportAPI.getMine()
            ]);
            setBins(binsRes.data.data || []);
            setReports(reportsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load map data:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    const legendItems = [
        { color: '#00C853', label: 'Normal (<80%)' },
        { color: '#FFAB00', label: 'Warning (80-89%)' },
        { color: '#FF1744', label: 'Critical (90-99%)' },
        { color: '#D50000', label: 'Overflow (100%+)' },
        { color: '#7C4DFF', label: 'Citizen Report', border: true }
    ];
    const binMarkers = useMemo(
        () => bins.filter((bin) => bin.location?.coordinates?.length === 2),
        [bins]
    );
    const reportMarkers = useMemo(
        () => reports.filter((report) => report.location?.coordinates?.length === 2),
        [reports]
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>🗺️ Waste Map</h1>
                    <p>Real-time view of waste bins and citizen reports</p>
                </div>
                {!isAdmin && (
                    <Link to="/report" className="btn btn-primary">
                        + Report Issue
                    </Link>
                )}
            </div>

            {/* Legend */}
            <div style={{
                display: 'flex',
                gap: 'var(--space-md)',
                flexWrap: 'wrap',
                marginBottom: 'var(--space-lg)',
                padding: 'var(--space-md)',
                border: 'var(--border)',
                background: 'var(--bg-card)',
                boxShadow: 'var(--shadow-sm)'
            }}>
                {legendItems.map((item, i) => (
                    <span key={i} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        fontFamily: 'var(--font-display)'
                    }}>
                        <span style={{
                            width: 14,
                            height: 14,
                            background: item.color,
                            display: 'inline-block',
                            border: item.border ? '2px solid #B388FF' : 'var(--border)'
                        }} />
                        {item.label}
                    </span>
                ))}
            </div>

            <div className="map-container map-fullscreen">
                <MapContainer center={center} zoom={13} scrollWheelZoom={true}>
                    <ChangeView center={center} />
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {binMarkers.map((bin) => (
                        <CircleMarker
                            key={bin._id}
                            center={[bin.location.coordinates[1], bin.location.coordinates[0]]}
                            radius={bin.currentFillLevel >= 90 ? 10 : 8}
                            fillColor={statusColor[bin.status] || '#00C853'}
                            color={statusColor[bin.status] || '#00C853'}
                            weight={2}
                            opacity={0.9}
                            fillOpacity={0.7}
                        >
                            <Popup>
                                <div style={{ minWidth: 160, fontFamily: 'var(--font-body)', color: 'var(--text-primary)' }}>
                                    <strong style={{ fontFamily: 'var(--font-display)' }}>{bin.label}</strong><br />
                                    <span style={{ fontSize: '.85rem' }}>
                                        Fill Level: <strong style={{ color: statusColor[bin.status] }}>{Math.round(bin.currentFillLevel)}%</strong><br />
                                        Status: <span className={`badge badge-${bin.status === 'normal' ? 'green' : bin.status === 'warning' ? 'yellow' : 'red'}`}>{bin.status}</span><br />
                                        Zone: {bin.zone}<br />
                                        {bin.priorityScore !== undefined && <>Priority: {bin.priorityScore}<br /></>}
                                    </span>
                                </div>
                            </Popup>
                        </CircleMarker>
                    ))}

                    {reportMarkers.map((report) => (
                        <CircleMarker
                            key={report._id}
                            center={[report.location.coordinates[1], report.location.coordinates[0]]}
                            radius={7}
                            fillColor="#7C4DFF"
                            color="#B388FF"
                            weight={2}
                            opacity={0.9}
                            fillOpacity={0.6}
                        >
                            <Popup>
                                <div style={{ minWidth: 140, fontFamily: 'var(--font-body)', color: 'var(--text-primary)' }}>
                                    <strong style={{ fontFamily: 'var(--font-display)' }}>⚠️ {categoryLabel[report.category]}</strong><br />
                                    <span style={{ fontSize: '.85rem' }}>
                                        {report.description?.slice(0, 80)}<br />
                                        Status: {report.status}<br />
                                    </span>
                                </div>
                            </Popup>
                        </CircleMarker>
                    ))}
                </MapContainer>
            </div>
        </div>
    );
}
