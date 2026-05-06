import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

const pageTitles = {
    '/': 'Overview',
    '/map': 'Map View',
    '/report': 'Report Issue',
    '/my-reports': 'My Reports',
    '/dashboard': 'Dashboard',
    '/bins': 'Bin Management',
    '/routes': 'Route Planner',
    '/analytics': 'Analytics',
    '/notifications': 'Notifications',
    '/operator/routes': 'Assigned Routes',
    '/operator/bins': 'Priority Bins',
    '/operator/notifications': 'Notifications'
};

export default function Layout() {
    const { user } = useAuth();
    const location = useLocation();
    const currentPage = pageTitles[location.pathname] || 'CleanRoute AI';

    const greeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    };

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content">
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 'var(--space-lg)',
                    paddingBottom: 'var(--space-md)',
                    borderBottom: '2px dashed #E0E0E0',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)'
                }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {currentPage}
                    </span>
                    <span>
                        {greeting()}, <strong style={{ color: 'var(--text-primary)' }}>{user?.name?.split(' ')[0]}</strong>
                    </span>
                </div>
                <Outlet />
            </main>
        </div>
    );
}
