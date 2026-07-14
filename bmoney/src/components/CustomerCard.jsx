import React from 'react';

export default function CustomerCard({ customer, onClick }) {
  const { name, loanAmount, loanBatches = [], paidCount, overdueCount,
    totalInstallments, progress, totalPenalty } = customer;

  const initials = name.split(' ').map(w => w[0]).filter(Boolean).join('').slice(0, 2).toUpperCase();

  const formatVND = (n) => new Intl.NumberFormat('vi-VN').format(n || 0) + ' đ';
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '-';

  const hasOverdue = overdueCount > 0;
  const isComplete = paidCount === totalInstallments && totalInstallments > 0;

  const borderColor = hasOverdue
    ? 'rgba(239,68,68,0.3)'
    : isComplete
      ? 'rgba(34,197,94,0.3)'
      : 'var(--border)';

  // Earliest upcoming installment across all batches
  const today = new Date();
  const allInstallments = loanBatches.flatMap(b => b.installments);
  const nextDue = allInstallments
    .filter(i => i.status === 'upcoming')
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

  return (
    <div
      id={`customer-card-${customer.id}`}
      className="customer-card"
      onClick={onClick}
      style={{ borderColor }}
    >
      <div className="customer-avatar">{initials || '?'}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Name + Status badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div className="customer-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {name}
          </div>
          {hasOverdue
            ? <span className="badge badge-overdue">⚠️ Trễ {overdueCount}</span>
            : isComplete
              ? <span className="badge badge-done">✅ Xong</span>
              : <span className="badge badge-upcoming">💳 Đang vay</span>
          }
        </div>

        {/* Batch count */}
        <div className="customer-meta">
          📦 {loanBatches.length} đợt vay &nbsp;·&nbsp; Tổng: {formatVND(loanAmount)}
        </div>

        {/* Batch list */}
        {loanBatches.map((b, i) => (
          <div key={b.batchIndex} style={{
            fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px',
            display: 'flex', gap: '6px', alignItems: 'center'
          }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Đợt {b.batchIndex}:</span>
            <span>{formatVND(b.loanAmount)}</span>
            <span>·</span>
            <span>{formatDate(b.loanDate)}</span>
            <span>·</span>
            <span>{b.months} tháng</span>
          </div>
        ))}

        {/* Overdue penalty */}
        {hasOverdue && totalPenalty > 0 && (
          <div style={{ fontSize: '12px', color: 'var(--accent-red)', marginTop: '6px', fontWeight: '600' }}>
            💸 Lãi phạt: {formatVND(totalPenalty)}
          </div>
        )}

        {/* Next due date */}
        {nextDue && !isComplete && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            📆 Kỳ tới: {new Date(nextDue.date).toLocaleDateString('vi-VN')}
          </div>
        )}

        {/* Progress bar */}
        <div className="progress-bar-wrap">
          <div className="progress-label">
            <span>Đã trả {paidCount}/{totalInstallments} kỳ</span>
            <span>{progress}%</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${progress}%`,
                background: isComplete
                  ? 'linear-gradient(90deg,#22c55e,#16a34a)'
                  : hasOverdue
                    ? 'linear-gradient(90deg,#f97316,#ef4444)'
                    : 'linear-gradient(90deg,#3b82f6,#8b5cf6)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
