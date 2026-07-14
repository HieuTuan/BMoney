import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { parseExcelFile } from '../utils/excelParser';
import CustomerCard from '../components/CustomerCard';
import CustomerDetailModal from '../components/CustomerDetailModal';

export default function DashboardPage() {
  const { user } = useAuth();
  const { customers, addCustomers, clearData } = useData();
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const fileInputRef = useRef();

  const handleFiles = async (files) => {
    setUploadError('');
    setUploading(true);
    try {
      const results = [];
      for (const file of files) {
        if (!file.name.match(/\.xlsx?$/i)) continue;
        const data = await parseExcelFile(file);
        results.push(...data);
      }
      if (results.length > 0) {
        addCustomers(results);
      } else {
        setUploadError('Không tìm thấy dữ liệu hợp lệ trong file Excel');
      }
    } catch (err) {
      setUploadError('Lỗi đọc file: ' + err.message);
    }
    setUploading(false);
  };

  const onFileChange = (e) => handleFiles(Array.from(e.target.files));

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(Array.from(e.dataTransfer.files));
  };

  // Stats — use aggregated fields from DataContext (multi-batch aware)
  const totalLoan = customers.reduce((s, c) => s + (c.loanAmount || 0), 0);
  const totalOverdue = customers.filter(c => c.overdueCount > 0).length;
  const totalPenalty = customers.reduce((s, c) => s + (c.totalPenalty || 0), 0);
  const avgProgress = customers.length > 0
    ? Math.round(customers.reduce((s, c) => s + (c.progress || 0), 0) / customers.length)
    : 0;

  // Filter
  let filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.cccd.includes(search)
  );

  if (filterStatus === 'overdue') filtered = filtered.filter(c => c.overdueCount > 0);
  else if (filterStatus === 'done') filtered = filtered.filter(c => c.paidCount === c.totalInstallments && c.totalInstallments > 0);
  else if (filterStatus === 'active') filtered = filtered.filter(c => c.overdueCount === 0 && c.paidCount < c.totalInstallments);

  const formatVND = (n) => new Intl.NumberFormat('vi-VN').format(n) + ' đ';

  return (
    <div className="page-content animate-fade-in">
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card" style={{ '--stat-color': '#3b82f6' }}>
          <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.15)' }}>👥</div>
          <div className="stat-value">{customers.length}</div>
          <div className="stat-label">Tổng khách hàng</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#22c55e' }}>
          <div className="stat-icon" style={{ background: 'rgba(34,197,94,0.15)' }}>💵</div>
          <div className="stat-value" style={{ fontSize: '18px' }}>{formatVND(totalLoan)}</div>
          <div className="stat-label">Tổng tiền đã cho vay</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#ef4444' }}>
          <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.15)' }}>⚠️</div>
          <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{totalOverdue}</div>
          <div className="stat-label">Khách hàng trễ hạn</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#f97316' }}>
          <div className="stat-icon" style={{ background: 'rgba(249,115,22,0.15)' }}>📊</div>
          <div className="stat-value" style={{ fontSize: '18px', color: totalPenalty > 0 ? 'var(--accent-red)' : 'var(--text-primary)' }}>
            {formatVND(totalPenalty)}
          </div>
          <div className="stat-label">Tổng tiền lãi phạt</div>
        </div>
      </div>

      {/* Upload zone (admin only) */}
      {user.role === 'admin' && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <span className="card-title">📂 Import dữ liệu Excel</span>
            {customers.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => { if(confirm('Xoá toàn bộ dữ liệu?')) clearData(); }}>
                🗑️ Xoá tất cả
              </button>
            )}
          </div>
          <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <>
                <div style={{ fontSize: '36px', marginBottom: '8px' }}>⏳</div>
                <div className="upload-text">Đang xử lý file...</div>
              </>
            ) : (
              <>
                <div className="upload-icon">📊</div>
                <div className="upload-text">Kéo thả hoặc click để chọn file Excel</div>
                <div className="upload-sub">Hỗ trợ: .xlsx, .xls — Có thể chọn nhiều file</div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            multiple
            style={{ display: 'none' }}
            onChange={onFileChange}
          />
          {uploadError && (
            <div className="login-error" style={{ marginTop: '12px', marginBottom: 0 }}>⚠️ {uploadError}</div>
          )}
        </div>
      )}

      {/* Customer list */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <span className="card-title">👤 Danh sách khách hàng</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto' }}>
            <select
              id="filter-status"
              className="form-input"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              style={{ width: 'auto', padding: '7px 12px', fontSize: '13px' }}
            >
              <option value="all">Tất cả</option>
              <option value="overdue">Trễ hạn</option>
              <option value="active">Đang vay</option>
              <option value="done">Hoàn thành</option>
            </select>
            <input
              id="search-customer"
              className="form-input"
              type="text"
              placeholder="🔍 Tìm kiếm tên, CCCD..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '220px' }}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">
              {customers.length === 0 ? 'Chưa có dữ liệu' : 'Không tìm thấy khách hàng'}
            </div>
            <div className="empty-desc">
              {customers.length === 0
                ? user.role === 'admin'
                  ? 'Hãy upload file Excel để bắt đầu'
                  : 'Admin chưa upload dữ liệu'
                : 'Thử tìm kiếm với từ khóa khác'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px' }}>
            {filtered.map(customer => (
              <CustomerCard
                key={customer.id}
                customer={customer}
                onClick={() => setSelectedCustomer(customer)}
              />
            ))}
          </div>
        )}
      </div>

      {selectedCustomer && (
        <CustomerDetailModal
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      )}
    </div>
  );
}
