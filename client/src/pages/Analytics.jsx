import { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    PieChart, Pie, Cell, ResponsiveContainer, Legend,
    LineChart, Line
} from 'recharts';

const COLORS = ['#00C853', '#7C4DFF', '#FFAB00', '#FF1744', '#2979FF', '#FF4081'];

export default function Analytics() {
    const [summary, setSummary] = useState(null);
    const [reportStats, setReportStats] = useState(null);
    const [trends, setTrends] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadAnalytics();
    }, []);

    const loadAnalytics = async () => {
        setError('');
        try {
            const [summaryRes, reportRes, trendRes] = await Promise.all([
                analyticsAPI.getSummary(),
                analyticsAPI.getReportStats(),
                analyticsAPI.getTrends(7)
            ]);
            setSummary(summaryRes.data.data);
            setReportStats(reportRes.data.data);
            setTrends(trendRes.data.data || []);
        } catch (err) {
            console.error('Failed to load analytics:', err);
            setError(err.response?.data?.error || 'Failed to load analytics.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

    const categoryData = reportStats?.byCategory?.map(c => ({
        name: (c._id || 'Unknown').replace('_', ' '),
        value: c.count
    })) || [];

    const statusData = reportStats?.byStatus?.map(s => ({
        name: s._id || 'Unknown',
        value: s.count
    })) || [];

    const trendMap = {};
    trends.forEach(t => {
        const date = t._id?.date;
        if (!date) return;
        if (!trendMap[date]) trendMap[date] = { date, avgFill: 0, count: 0 };
        trendMap[date].avgFill += t.avgFill;
        trendMap[date].count += 1;
    });
    const trendData = Object.values(trendMap).map(t => ({
        date: t.date,
        avgFill: Math.round(t.avgFill / t.count)
    })).sort((a, b) => a.date.localeCompare(b.date));

    const tooltipStyle = {
        background: '#1A1A1A',
        border: '3px solid #1A1A1A',
        borderRadius: 0,
        color: '#FFFBF0',
        fontFamily: 'var(--font-body)'
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1>📊 Analytics</h1>
                    <p>Waste management insights and trends</p>
                </div>
            </div>

            {error && (
                <div className="card" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', fontWeight: 700 }}>
                    {error}
                </div>
            )}

            {/* Quick stats */}
            {summary && (
                <div className="kpi-grid" style={{ marginBottom: 'var(--space-xl)' }}>
                    <div className="kpi-card">
                        <div className="kpi-icon green">📈</div>
                        <div className="kpi-content">
                            <h3>{summary.avgFillLevel}%</h3>
                            <p>Average Fill Level</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon blue">⏱️</div>
                        <div className="kpi-content">
                            <h3>{reportStats?.avgResolutionHours || 0}h</h3>
                            <p>Avg Resolution Time</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon purple">📋</div>
                        <div className="kpi-content">
                            <h3>{summary.totalReports}</h3>
                            <p>Total Reports</p>
                        </div>
                    </div>
                    <div className="kpi-card">
                        <div className="kpi-icon yellow">🗑️</div>
                        <div className="kpi-content">
                            <h3>{summary.totalBins}</h3>
                            <p>Total Bins Monitored</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid-2">
                {/* Fill Level Trends */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>📈 Fill Level Trend (7 days)</h3>
                    {trendData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                                <XAxis dataKey="date" tick={{ fill: '#555', fontSize: 12, fontFamily: 'Space Grotesk' }} />
                                <YAxis tick={{ fill: '#555', fontSize: 12, fontFamily: 'Space Grotesk' }} unit="%" />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Line type="monotone" dataKey="avgFill" stroke="#00C853" strokeWidth={3} dot={{ fill: '#00C853', stroke: '#1A1A1A', strokeWidth: 2, r: 5 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>No trend data available</p></div>
                    )}
                </div>

                {/* Reports by Category */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>📊 Reports by Category</h3>
                    {categoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label stroke="#1A1A1A" strokeWidth={2}>
                                    {categoryData.map((_, idx) => (
                                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={tooltipStyle} />
                                <Legend wrapperStyle={{ color: '#555', fontSize: 12, fontFamily: 'Space Grotesk' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>No report data available</p></div>
                    )}
                </div>

                {/* Reports by Status */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>📋 Reports by Status</h3>
                    {statusData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={statusData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                                <XAxis dataKey="name" tick={{ fill: '#555', fontSize: 12, fontFamily: 'Space Grotesk' }} />
                                <YAxis tick={{ fill: '#555', fontSize: 12, fontFamily: 'Space Grotesk' }} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Bar dataKey="value" fill="#7C4DFF" stroke="#1A1A1A" strokeWidth={2} radius={[0, 0, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>No status data available</p></div>
                    )}
                </div>
            </div>
        </div>
    );
}
