import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { reportAPI } from '../services/api';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

function LocationPicker({ position, setPosition }) {
    useMapEvents({
        click(e) {
            setPosition([e.latlng.lat, e.latlng.lng]);
        }
    });
    return position ? <Marker position={position} /> : null;
}

export default function ReportPage() {
    const [form, setForm] = useState({
        category: 'overflow',
        description: ''
    });
    const [position, setPosition] = useState(null);
    const [images, setImages] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleImageChange = (e) => {
        const selected = Array.from(e.target.files).slice(0, 3);
        const invalid = selected.find((file) => !ALLOWED_IMAGE_TYPES.includes(file.type));
        const oversized = selected.find((file) => file.size > MAX_IMAGE_SIZE);

        if (invalid) {
            setImages([]);
            setError('Please upload only jpeg, jpg, png, webp, or gif images.');
            return;
        }

        if (oversized) {
            setImages([]);
            setError('Each image must be 5MB or smaller.');
            return;
        }

        setError('');
        setImages(selected);
    };

    useEffect(() => {
        const urls = images.map((image) => URL.createObjectURL(image));
        setPreviewUrls(urls);
        return () => urls.forEach((url) => URL.revokeObjectURL(url));
    }, [images]);

    const detectLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
                (err) => setError('Could not detect location. Please click on the map.')
            );
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!position) {
            setError('Please select a location on the map or use "Detect Location".');
            return;
        }

        if (!form.category) {
            setError('Please choose an issue category.');
            return;
        }

        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('category', form.category);
            formData.append('description', form.description);
            formData.append('latitude', position[0]);
            formData.append('longitude', position[1]);

            images.forEach(img => formData.append('images', img));

            await reportAPI.create(formData);
            setSuccess(true);

            setTimeout(() => navigate('/my-reports'), 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to submit report.');
        } finally {
            setLoading(false);
        }
    };

    const categories = [
        { value: 'overflow', icon: '🗑️', label: 'Overflowing Bin' },
        { value: 'illegal_dump', icon: '🚫', label: 'Illegal Dump' },
        { value: 'damage', icon: '🔧', label: 'Damaged Bin' },
        { value: 'other', icon: '❓', label: 'Other' }
    ];

    if (success) {
        return (
            <div style={{ textAlign: 'center', padding: 'var(--space-3xl)' }}>
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 80,
                    height: 80,
                    border: 'var(--border)',
                    boxShadow: 'var(--shadow)',
                    background: '#C8F7DC',
                    fontSize: '2.5rem',
                    marginBottom: 'var(--space-lg)'
                }}>✅</div>
                <h2>Report Submitted!</h2>
                <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-sm)' }}>
                    Thank you for helping keep our city clean. Redirecting...
                </p>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>📝 Report an Issue</h1>
                    <p>Help us track waste problems in your area</p>
                </div>
            </div>

            <div className="grid-2">
                {/* Form */}
                <div className="card">
                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div style={{
                                padding: 'var(--space-sm) var(--space-md)',
                                background: 'var(--danger-50)',
                                border: '2px solid var(--accent-red)',
                                marginBottom: 'var(--space-md)',
                                fontWeight: 600,
                                fontSize: '0.85rem',
                                color: 'var(--accent-red)'
                            }}>
                                {error}
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Category</label>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-sm)' }}>
                                {categories.map(cat => (
                                    <button
                                        key={cat.value}
                                        type="button"
                                        onClick={() => setForm({ ...form, category: cat.value })}
                                        style={{
                                            padding: 'var(--space-md)',
                                            border: 'var(--border)',
                                            background: form.category === cat.value ? 'var(--accent-yellow)' : 'var(--bg-card)',
                                            cursor: 'pointer',
                                            fontFamily: 'var(--font-display)',
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            boxShadow: form.category === cat.value ? 'var(--shadow-sm)' : 'none',
                                            transition: 'all var(--transition-fast)',
                                            textAlign: 'center'
                                        }}
                                    >
                                        <div style={{ fontSize: '1.3rem', marginBottom: '4px' }}>{cat.icon}</div>
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="rpt-desc">Description</label>
                            <textarea
                                id="rpt-desc"
                                name="description"
                                className="form-textarea"
                                placeholder="Describe the issue..."
                                value={form.description}
                                onChange={handleChange}
                                maxLength={1000}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="rpt-images">Photos (optional, max 3)</label>
                            <input
                                id="rpt-images"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageChange}
                                className="form-input"
                                style={{ padding: 'var(--space-sm)' }}
                            />
                            {images.length > 0 && (
                                <div style={{ marginTop: 'var(--space-sm)' }}>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 'var(--space-xs)' }}>
                                        {images.length} file(s) selected
                                    </p>
                                    <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
                                        {previewUrls.map((url, index) => (
                                            <div
                                                key={url}
                                                style={{
                                                    width: 82,
                                                    height: 64,
                                                    border: 'var(--border)',
                                                    background: 'var(--bg-base)',
                                                    overflow: 'hidden',
                                                    boxShadow: 'var(--shadow-sm)'
                                                }}
                                                title={images[index]?.name}
                                            >
                                                <img
                                                    src={url}
                                                    alt={`Selected report upload ${index + 1}`}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="form-group">
                            <label className="form-label">Location</label>
                            <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center' }}>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={detectLocation}>
                                    📍 Detect My Location
                                </button>
                                {position && (
                                    <span style={{
                                        fontSize: '0.78rem',
                                        color: 'var(--text-secondary)',
                                        fontFamily: 'var(--font-mono, var(--font-body))',
                                        padding: '2px 8px',
                                        border: '2px solid var(--border-color)',
                                        background: 'var(--bg-base)'
                                    }}>
                                        {position[0].toFixed(4)}, {position[1].toFixed(4)}
                                    </span>
                                )}
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                Or click on the map to set location →
                            </p>
                        </div>

                        <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                            {loading ? 'Submitting...' : '📤 Submit Report'}
                        </button>
                    </form>
                </div>

                {/* Map picker */}
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="map-container">
                        <MapContainer
                            center={position || [12.9716, 77.5946]}
                            zoom={13}
                            scrollWheelZoom={true}
                            style={{ height: '500px' }}
                        >
                            <TileLayer
                                attribution='&copy; OpenStreetMap'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <LocationPicker position={position} setPosition={setPosition} />
                        </MapContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
