import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Layout from './components/Layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';

const CitizenHome = lazy(() => import('./pages/CitizenHome'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ReportPage = lazy(() => import('./pages/ReportPage'));
const MyReports = lazy(() => import('./pages/MyReports'));
const RoutePlanner = lazy(() => import('./pages/RoutePlanner'));
const BinManagement = lazy(() => import('./pages/BinManagement'));
const Analytics = lazy(() => import('./pages/Analytics'));
const OperatorOverview = lazy(() => import('./pages/OperatorOverview'));
const OperatorRoutes = lazy(() => import('./pages/OperatorRoutes'));
const OperatorPriorityBins = lazy(() => import('./pages/OperatorPriorityBins'));
const OperatorNotifications = lazy(() => import('./pages/OperatorNotifications'));

function PageLoader() {
    return (
        <div className="loading-spinner" style={{ minHeight: '40vh' }}>
            <div className="spinner"></div>
        </div>
    );
}

function App() {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-spinner">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
        <Routes>
            {/* Public routes */}
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />

            {/* Protected routes */}
            {user ? (
                <Route element={<Layout />}>
                    <Route path="/" element={
                        user.role === 'admin' ? <AdminDashboard /> : user.role === 'operator' ? <OperatorOverview /> : <CitizenHome />
                    } />
                    {user.role !== 'operator' && <Route path="/map" element={<CitizenHome />} />}
                    <Route path="/notifications" element={<OperatorNotifications />} />
                    {user.role === 'citizen' && (
                        <>
                            <Route path="/report" element={<ReportPage />} />
                            <Route path="/my-reports" element={<MyReports />} />
                        </>
                    )}

                    {/* Admin only */}
                    {user.role === 'admin' && (
                        <>
                            <Route path="/dashboard" element={<AdminDashboard />} />
                            <Route path="/bins" element={<BinManagement />} />
                            <Route path="/routes" element={<RoutePlanner />} />
                            <Route path="/analytics" element={<Analytics />} />
                        </>
                    )}

                    {user.role === 'operator' && (
                        <>
                            <Route path="/operator/routes" element={<OperatorRoutes />} />
                            <Route path="/operator/bins" element={<OperatorPriorityBins />} />
                            <Route path="/operator/notifications" element={<OperatorNotifications />} />
                        </>
                    )}

                    <Route path="*" element={<Navigate to="/" />} />
                </Route>
            ) : (
                <Route path="*" element={<Navigate to="/login" />} />
            )}
        </Routes>
        </Suspense>
        </ErrorBoundary>
    );
}

export default App;
