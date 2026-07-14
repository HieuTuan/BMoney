import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const [dailyPenalty] = useState(50000);

  return (
    <div className="page-content animate-fade-in">
      <div className="card" style={{ maxWidth: '600px', marginBottom: '20px' }}>
        <div className="card-header">
          <span className="card-title">👤 Thông tin tài khoản</span>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <div className="info-label">Tên tài khoản</div>
            <div className="info-value">{user.name}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Vai trò</div>
            <div className="info-value">
              <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                {user.role === 'admin' ? '👑 Admin' : '👤 User'}
              </span>
            </div>
          </div>
          <div className="info-item">
            <div className="info-label">Username</div>
            <div className="info-value">{user.username}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Phân quyền</div>
            <div className="info-value" style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '400' }}>
              {user.role === 'admin'
                ? 'Upload data, đánh dấu trả tiền, xoá data'
                : 'Xem lịch thanh toán'}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '600px', marginBottom: '20px' }}>
        <div className="card-header">
          <span className="card-title">⚙️ Cấu hình hệ thống</span>
        </div>
        <div className="info-grid">
          <div className="info-item">
            <div className="info-label">Lãi phạt mỗi ngày</div>
            <div className="info-value" style={{ color: 'var(--accent-red)' }}>
              {new Intl.NumberFormat('vi-VN').format(dailyPenalty)} đ / ngày
            </div>
          </div>
          <div className="info-item">
            <div className="info-label">Cách tính</div>
            <div className="info-value" style={{ fontSize: '12px', fontWeight: '400', color: 'var(--text-secondary)' }}>
              Số ngày trễ × 50.000đ
            </div>
          </div>
        </div>

        <div className="alert alert-info" style={{ marginTop: '12px' }}>
          <span>ℹ️</span>
          <span>Tiền phạt được tính tự động từ ngày đến hạn đến hôm nay với mức 50.000đ mỗi ngày trễ.</span>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <span className="card-title">🚪 Đăng xuất</span>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Đăng xuất khỏi hệ thống. Dữ liệu đã lưu sẽ được giữ nguyên.
        </p>
        <button id="logout-btn" className="btn btn-danger" onClick={logout}>
          🚪 Đăng xuất
        </button>
      </div>
    </div>
  );
}
