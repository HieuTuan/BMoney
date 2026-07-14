import React from 'react';
import { useData } from '../context/DataContext';
import { getDaysOverdue } from '../utils/excelParser';

function formatVND(n) {
  return new Intl.NumberFormat('vi-VN').format(n || 0) + ' đ';
}

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('vi-VN');
}

export default function OverduePage() {
  const { customers } = useData();

  // Flatten all overdue installments across all customers and batches
  const overdueRows = [];
  customers.forEach(c => {
    (c.loanBatches || []).forEach(b => {
      b.installments
        .filter(i => i.status === 'overdue')
        .forEach(inst => {
          const daysOverdue = getDaysOverdue(inst.date);
          overdueRows.push({
            customer: c,
            batch: b,
            inst,
            daysOverdue,
          });
        });
    });
  });

  // Sort by most overdue
  overdueRows.sort((a, b) => b.daysOverdue - a.daysOverdue);

  const totalPenaltyAll = overdueRows.reduce((s, r) => s + r.inst.penalty, 0);
  const totalDueAll = overdueRows.reduce((s, r) => s + r.inst.totalDue, 0);
  const affectedCustomers = new Set(overdueRows.map(r => r.customer.id)).size;

  return (
    <div className="page-content animate-fade-in">
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card" style={{ '--stat-color': '#ef4444' }}>
          <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.15)' }}>👥</div>
          <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{affectedCustomers}</div>
          <div className="stat-label">Khách hàng trễ hạn</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#f97316' }}>
          <div className="stat-icon" style={{ background: 'rgba(249,115,22,0.15)' }}>🗓️</div>
          <div className="stat-value" style={{ color: 'var(--accent-orange)' }}>{overdueRows.length}</div>
          <div className="stat-label">Tổng kỳ trễ hạn</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#eab308' }}>
          <div className="stat-icon" style={{ background: 'rgba(234,179,8,0.15)' }}>📈</div>
          <div className="stat-value" style={{ fontSize: '18px', color: 'var(--accent-gold)' }}>
            {formatVND(totalPenaltyAll)}
          </div>
          <div className="stat-label">Tổng lãi phạt tích lũy</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#ef4444' }}>
          <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.15)' }}>💸</div>
          <div className="stat-value" style={{ fontSize: '18px', color: 'var(--accent-red)' }}>
            {formatVND(totalDueAll)}
          </div>
          <div className="stat-label">Tổng phải thu (gốc + lãi)</div>
        </div>
      </div>

      {overdueRows.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🎉</div>
            <div className="empty-title">Không có kỳ nào trễ hạn!</div>
            <div className="empty-desc">Tất cả khách hàng đang thanh toán đúng hạn</div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <span className="card-title">🔴 Chi tiết các kỳ trễ hạn</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Lãi phạt: 50.000đ / ngày · Tính đến hôm nay
            </span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Khách hàng</th>
                  <th>Đợt</th>
                  <th>Kỳ</th>
                  <th>Hạn trả</th>
                  <th>Tiền gốc/kỳ</th>
                  <th>Số ngày trễ</th>
                  <th>Lãi phạt</th>
                  <th>Tổng phải trả</th>
                </tr>
              </thead>
              <tbody>
                {overdueRows.map(({ customer: c, batch: b, inst, daysOverdue }, rowIdx) => (
                  <tr key={`${c.id}-b${b.batchIndex}-${inst.no}`} id={`overdue-row-${c.id}-b${b.batchIndex}-${inst.no}`}>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.cccd}</div>
                    </td>
                    <td>
                      <span className="badge badge-pending">Đợt {b.batchIndex}</span>
                    </td>
                    <td>
                      <span className="badge badge-overdue">Kỳ {inst.no}</span>
                    </td>
                    <td>
                      <div style={{ color: 'var(--accent-red)', fontWeight: '600', fontSize: '13px' }}>
                        {formatDate(inst.date)}
                      </div>
                    </td>
                    <td style={{ fontWeight: '600' }}>{formatVND(inst.amount)}</td>
                    <td>
                      <div style={{
                        fontWeight: '800',
                        color: daysOverdue > 30 ? 'var(--accent-red)' : 'var(--accent-orange)',
                        fontSize: '14px',
                      }}>
                        {daysOverdue} ngày
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        × 50.000đ/ngày
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--accent-red)' }}>{formatVND(inst.penalty)}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '900', fontSize: '14px', color: 'var(--accent-red)' }}>
                        {formatVND(inst.totalDue)}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        gốc + lãi
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--border)' }}>
                  <td colSpan={6} style={{ padding: '12px 16px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                    Tổng cộng ({overdueRows.length} kỳ)
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: '800', color: 'var(--accent-red)' }}>
                    {formatVND(totalPenaltyAll)}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: '900', fontSize: '15px', color: 'var(--accent-red)' }}>
                    {formatVND(totalDueAll)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
