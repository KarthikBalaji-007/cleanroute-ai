import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiMap, FiAlertCircle, FiBell, FiFileText, FiTruck, FiBarChart2, FiTrash2, FiLogOut, FiHome, FiPlus } from 'react-icons/fi';

export default function Sidebar() {
    const { user, logout, isAdmin, isOperator } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

    return (
        <nav className="sidebar">
            <div className="sidebar-logo">
                <span className="logo-icon">♻️</span>
                <h1>CleanRoute<span style={{ color: 'var(--accent-green)' }}> AI</span></h1>
            </div>

            <div className="sidebar-nav">
                <div className="sidebar-section-label">Navigation</div>
                <NavLink to="/" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} end>
                    <span className="icon"><FiHome /></span> {isOperator ? 'Operations Overview' : 'Overview'}
                </NavLink>
                {!isAdmin && !isOperator && (
                    <>
                        <NavLink to="/map" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiMap /></span> Map View
                        </NavLink>
                        <div className="sidebar-section-label">Citizen</div>
                        <NavLink to="/report" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiPlus /></span> Report Issue
                        </NavLink>
                        <NavLink to="/my-reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiFileText /></span> My Reports
                        </NavLink>
                        <NavLink to="/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiBell /></span> Notifications
                        </NavLink>
                    </>
                )}

                {isAdmin && (
                    <>
                        <NavLink to="/map" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiMap /></span> Map View
                        </NavLink>
                        <div className="sidebar-section-label">Admin Panel</div>
                        <NavLink to="/bins" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiTrash2 /></span> Bin Management
                        </NavLink>
                        <NavLink to="/routes" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiTruck /></span> Route Planner
                        </NavLink>
                        <NavLink to="/analytics" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiBarChart2 /></span> Analytics
                        </NavLink>
                        <NavLink to="/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiBell /></span> Notifications
                        </NavLink>
                    </>
                )}

                {isOperator && (
                    <>
                        <div className="sidebar-section-label">Operator</div>
                        <NavLink to="/operator/routes" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiTruck /></span> Assigned Routes
                        </NavLink>
                        <NavLink to="/operator/bins" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiAlertCircle /></span> Priority Bins
                        </NavLink>
                        <NavLink to="/operator/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon"><FiBell /></span> Notifications
                        </NavLink>
                    </>
                )}
            </div>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="avatar">{initials}</div>
                    <div className="user-info">
                        <div className="user-name">{user?.name}</div>
                        <div className="user-role">{user?.role}</div>
                    </div>
                </div>
                <button className="sidebar-link" onClick={handleLogout} style={{ marginTop: '.75rem', width: '100%', border: 'none', background: 'transparent' }}>
                    <span className="icon"><FiLogOut /></span> Sign Out
                </button>
            </div>
        </nav>
    );
}
