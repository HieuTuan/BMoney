import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import OverduePage from './pages/OverduePage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

function NavItem({ icon, label, page, currentPage, setPage }) {
  return (
    <div
      id={`nav-${page}`}
      className={`nav-item ${currentPage === page ? 'active' : ''}`}
      onClick={() => setPage(page)}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function AppLayout() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return <LoginPage />;

  const pageTitles = {
    dashboard: '🏠 Tổng quan',
    overdue: '⚠️ Trễ hạn',
    settings: '⚙️ Cài đặt',
  };

  return (
    <div className="app-container">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 99, display: 'none'
          }}
        />
      )}

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-mark">
            <div className="logo-icon">💰</div>
            <div>
              <div className="logo-text">BMoney</div>
              <div className="logo-sub">Quản lý cho vay</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Điều hướng</div>
          <NavItem icon="🏠" label="Tổng quan" page="dashboard" currentPage={page} setPage={setPage} />
          <NavItem icon="⚠️" label="Trễ hạn" page="overdue" currentPage={page} setPage={setPage} />

          <div className="nav-section-title" style={{ marginTop: '16px' }}>Hệ thống</div>
          <NavItem icon="⚙️" label="Cài đặt" page="settings" currentPage={page} setPage={setPage} />
        </nav>

        <div className="sidebar-footer">
          <div className="user-info-sidebar">
            <div className="user-avatar">
              {user.name[0]}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="user-name-sidebar">{user.name}</div>
              <div className="user-role-sidebar">
                {user.role === 'admin' ? '👑 Quản trị viên' : '👤 Người dùng'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="main-content">
        <div className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="btn btn-ghost btn-sm"
              style={{ display: 'none', padding: '8px' }}
              onClick={() => setSidebarOpen(p => !p)}
            >
              ☰
            </button>
            <div className="topbar-title">{pageTitles[page]}</div>
          </div>
          <div className="topbar-actions">
            <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
              {user.role === 'admin' ? '👑 Admin' : '👤 User'}
            </span>
            <button
              id="topbar-logout"
              className="btn btn-ghost btn-sm"
              onClick={logout}
            >
              🚪 Đăng xuất
            </button>
          </div>
        </div>

        {page === 'dashboard' && <DashboardPage />}
        {page === 'overdue' && <OverduePage />}
        {page === 'settings' && <SettingsPage />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AppLayout />
      </DataProvider>
    </AuthProvider>
  );
}
