import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { getDaysOverdue } from '../utils/excelParser';

const DAILY_PENALTY = 50000;

function formatVND(n) {
  if (!n && n !== 0) return '-';
  return new Intl.NumberFormat('vi-VN').format(n) + ' đ';
}

function formatDate(d, opts) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('vi-VN', opts || { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateFull(d) {
  if (!d) return '-';
  const date = new Date(d);
  const weekdays = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return `${weekdays[date.getDay()]}, ${formatDate(d)}`;
}

export default function CustomerDetailModal({ customer, onClose }) {
  const { user } = useAuth();
  const { updateInstallmentStatus } = useData();
  const isAdmin = user.role === 'admin';

  const [expandedBatch, setExpandedBatch] = useState(null); // null = all expanded

  const {
    name, cccd, birthYear, address, phone, receiverBank,
    loanBatches = [], paidCount, overdueCount, totalPenalty,
    progress, loanAmount, totalInstallments,
  } = customer;

  const isComplete = paidCount === totalInstallments && totalInstallments > 0;

  const handleMarkDone = (batchIndex, installmentNo) => {
    updateInstallmentStatus(customer.id, batchIndex, installmentNo, 'done');
  };

  const handleUndo = (batchIndex, installmentNo, instDate) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = new Date(instDate); d.setHours(0, 0, 0, 0);
    const newStatus = d < today ? 'overdue' : 'upcoming';
    updateInstallmentStatus(customer.id, batchIndex, installmentNo, newStatus);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: '700px' }}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <div className="modal-title">👤 {name}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              CCCD: {cccd} {birthYear ? `· Năm sinh: ${birthYear}` : ''}
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {/* Customer Info */}
        <div className="info-grid" style={{ marginBottom: '16px' }}>
          {address && (
            <div className="info-item" style={{ gridColumn: '1 / -1' }}>
              <div className="info-label">📍 Địa chỉ</div>
              <div className="info-value" style={{ fontSize: '13px', fontWeight: '400', color: 'var(--text-secondary)' }}>{address}</div>
            </div>
          )}
          {phone && (
            <div className="info-item">
              <div className="info-label">📱 Số điện thoại / TK</div>
              <div className="info-value" style={{ fontSize: '13px' }}>{phone}</div>
            </div>
          )}
          {receiverBank && (
            <div className="info-item" style={{ gridColumn: phone ? '' : '1 / -1' }}>
              <div className="info-label">🏦 Tài khoản ngân hàng</div>
              <div className="info-value" style={{ fontSize: '12px', fontWeight: '400', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                {receiverBank.split(/\r?\n/).map((line, i) => <div key={i}>{line}</div>)}
              </div>
            </div>
          )}
        </div>

        {/* Summary stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
          <div style={{ padding: '12px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tổng vay</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-blue)', marginTop: '4px' }}>{formatVND(loanAmount)}</div>
          </div>
          <div style={{ padding: '12px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tiến độ</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-green)', marginTop: '4px' }}>{paidCount}/{totalInstallments} kỳ</div>
          </div>
          <div style={{ padding: '12px', background: totalPenalty > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)', border: `1px solid ${totalPenalty > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`, borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Lãi phạt</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: totalPenalty > 0 ? 'var(--accent-red)' : 'var(--accent-green)', marginTop: '4px' }}>
              {totalPenalty > 0 ? formatVND(totalPenalty) : '✅ Không có'}
            </div>
          </div>
        </div>

        {/* Overall progress bar */}
        <div style={{ marginBottom: '20px' }}>
          <div className="progress-label" style={{ marginBottom: '6px' }}>
            <span style={{ fontWeight: '600', fontSize: '13px' }}>
              {isComplete ? '🎉 Đã hoàn thành tất cả kỳ' : `Tổng tiến độ: ${paidCount}/${totalInstallments} kỳ`}
            </span>
            <span style={{ fontWeight: '800', color: isComplete ? 'var(--accent-green)' : 'var(--text-secondary)' }}>{progress}%</span>
          </div>
          <div className="progress-bar" style={{ height: '8px' }}>
            <div className="progress-fill" style={{
              width: `${progress}%`,
              background: isComplete
                ? 'linear-gradient(90deg,#22c55e,#16a34a)'
                : overdueCount > 0
                  ? 'linear-gradient(90deg,#f97316,#ef4444)'
                  : 'linear-gradient(90deg,#3b82f6,#8b5cf6)',
            }} />
          </div>
        </div>

        <div className="divider" />

        {/* Each loan batch */}
        {loanBatches.map((batch) => {
          const batchOverdue = batch.overdueCount > 0;
          const batchDone = batch.isComplete;

          return (
            <div key={batch.batchIndex} style={{ marginBottom: '24px' }}>
              {/* Batch header */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px',
                background: batchOverdue
                  ? 'rgba(239,68,68,0.06)'
                  : batchDone
                    ? 'rgba(34,197,94,0.06)'
                    : 'rgba(59,130,246,0.06)',
                border: `1px solid ${batchOverdue ? 'rgba(239,68,68,0.2)' : batchDone ? 'rgba(34,197,94,0.2)' : 'rgba(59,130,246,0.2)'}`,
                borderRadius: '10px',
                marginBottom: '12px',
                flexWrap: 'wrap',
                gap: '8px',
              }}>
                <div>
                  <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--text-primary)' }}>
                    📦 Đợt {batch.batchIndex}
                    {batchDone && <span className="badge badge-done" style={{ marginLeft: '8px' }}>✅ Hoàn thành</span>}
                    {batchOverdue && <span className="badge badge-overdue" style={{ marginLeft: '8px' }}>⚠️ Trễ {batch.overdueCount} kỳ</span>}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.8' }}>
                    📅 Ngày vay: <strong style={{ color: 'var(--text-secondary)' }}>{formatDate(batch.loanDate)}</strong>
                    &nbsp;·&nbsp;
                    💰 Số tiền: <strong style={{ color: 'var(--accent-blue)' }}>{formatVND(batch.loanAmount)}</strong>
                    &nbsp;·&nbsp;
                    🗓️ {batch.months} tháng
                    &nbsp;·&nbsp;
                    💳 {formatVND(batch.monthlyPayment)}/tháng
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    ✅ Đã trả: <strong>{batch.paidCount}/{batch.installments.length} kỳ</strong>
                    {batch.totalPenalty > 0 && (
                      <span style={{ color: 'var(--accent-red)', marginLeft: '12px' }}>
                        💸 Phạt: <strong>{formatVND(batch.totalPenalty)}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tiến độ</div>
                    <div style={{ fontWeight: '800', fontSize: '18px', color: batchDone ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                      {batch.progress}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress bar for batch */}
              <div className="progress-bar" style={{ height: '4px', marginBottom: '12px' }}>
                <div className="progress-fill" style={{
                  width: `${batch.progress}%`,
                  background: batchDone
                    ? 'linear-gradient(90deg,#22c55e,#16a34a)'
                    : batchOverdue
                      ? 'linear-gradient(90deg,#f97316,#ef4444)'
                      : 'linear-gradient(90deg,#3b82f6,#8b5cf6)',
                }} />
              </div>

              {/* Installments timeline */}
              <div className="timeline">
                {batch.installments.map((inst, idx) => {
                  const daysOverdue = inst.status === 'overdue' ? getDaysOverdue(inst.date) : 0;

                  return (
                    <div key={inst.no} className="timeline-item">
                      <div className="timeline-line">
                        <div className={`timeline-dot ${inst.status}`} />
                        {idx < batch.installments.length - 1 && <div className="timeline-connector" />}
                      </div>

                      <div className={`timeline-content ${inst.status}`} style={{ flex: 1 }}>
                        {/* Row 1: Installment number + badges + amount */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>
                                Kỳ {inst.no}
                              </span>
                              {inst.status === 'done' && <span className="badge badge-done">✅ Đã trả</span>}
                              {inst.status === 'overdue' && <span className="badge badge-overdue">🔴 Trễ {daysOverdue} ngày</span>}
                              {inst.status === 'upcoming' && <span className="badge badge-upcoming">🔵 Sắp tới</span>}
                            </div>

                            {/* Full date info */}
                            <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>
                                📅 Hạn trả: <strong>{formatDateFull(inst.date)}</strong>
                              </div>

                              {/* Cost breakdown */}
                              <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                  <span style={{ color: 'var(--text-muted)' }}>💰 Tiền gốc:</span>
                                  <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{formatVND(inst.amount)}</span>
                                </div>
                                {inst.status === 'overdue' && inst.penalty > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                    <span style={{ color: 'var(--accent-red)' }}>
                                      📈 Lãi phạt ({daysOverdue} ngày × 50.000đ):
                                    </span>
                                    <span style={{ fontWeight: '700', color: 'var(--accent-red)' }}>{formatVND(inst.penalty)}</span>
                                  </div>
                                )}
                                {inst.status === 'done' && (
                                  <div style={{ fontSize: '11px', color: 'var(--accent-green)' }}>
                                    ✅ Đã trả gốc → không tính lãi phạt
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right: Total + action buttons */}
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                              {inst.status === 'overdue' ? 'Tổng phải trả' : 'Số tiền'}
                            </div>
                            <div style={{
                              fontWeight: '800', fontSize: '15px',
                              color: inst.status === 'done'
                                ? 'var(--accent-green)'
                                : inst.status === 'overdue'
                                  ? 'var(--accent-red)'
                                  : 'var(--accent-blue)',
                            }}>
                              {inst.status === 'overdue' ? formatVND(inst.totalDue) : formatVND(inst.amount)}
                            </div>

                            {/* Admin buttons */}
                            {isAdmin && inst.status !== 'done' && (
                              <button
                                id={`mark-done-${customer.id}-b${batch.batchIndex}-${inst.no}`}
                                className="btn btn-success btn-sm"
                                style={{ marginTop: '8px' }}
                                onClick={() => handleMarkDone(batch.batchIndex, inst.no)}
                              >
                                ✅ Đã trả gốc
                              </button>
                            )}
                            {isAdmin && inst.status === 'done' && (
                              <button
                                id={`undo-done-${customer.id}-b${batch.batchIndex}-${inst.no}`}
                                className="btn btn-ghost btn-sm"
                                style={{ marginTop: '8px', fontSize: '11px' }}
                                onClick={() => handleUndo(batch.batchIndex, inst.no, inst.date)}
                              >
                                ↩️ Hoàn tác
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Overdue total box */}
                        {inst.status === 'overdue' && inst.penalty > 0 && (
                          <div style={{
                            marginTop: '10px',
                            padding: '10px 14px',
                            background: 'rgba(239,68,68,0.08)',
                            border: '1px solid rgba(239,68,68,0.2)',
                            borderRadius: '8px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              Tổng phải trả (gốc + lãi):
                            </span>
                            <span style={{ fontWeight: '900', fontSize: '16px', color: 'var(--accent-red)' }}>
                              {formatVND(inst.totalDue)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
