import React, { createContext, useContext, useState } from 'react';
import { calcPenalty, getDaysOverdue } from '../utils/excelParser';

// Migrate: remove old v1 key if present
if (localStorage.getItem('bmoney_customers')) {
  localStorage.removeItem('bmoney_customers');
}

const DataContext = createContext(null);

function rehydrateCustomer(c) {
  return {
    ...c,
    loanBatches: c.loanBatches.map(b => ({
      ...b,
      loanDate: b.loanDate ? new Date(b.loanDate) : null,
      installments: b.installments.map(inst => ({
        ...inst,
        date: new Date(inst.date),
      })),
    })),
  };
}

function recalcBatch(batch) {
  const installments = batch.installments.map(inst => {
    // If principal is paid (done), penalty = 0 regardless of date
    const penalty = inst.status === 'done' ? 0 : calcPenalty(inst.date, inst.status);
    const daysOverdue = inst.status === 'overdue' ? getDaysOverdue(inst.date) : 0;
    return { ...inst, penalty, daysOverdue, totalDue: inst.amount + penalty };
  });
  const paidCount = installments.filter(i => i.status === 'done').length;
  const overdueCount = installments.filter(i => i.status === 'overdue').length;
  const totalPenalty = installments.reduce((s, i) => s + i.penalty, 0);
  return {
    ...batch,
    installments,
    paidCount,
    overdueCount,
    totalPenalty,
    progress: installments.length > 0 ? Math.round((paidCount / installments.length) * 100) : 0,
    isComplete: installments.length > 0 && paidCount === installments.length,
  };
}

function recalcCustomer(c) {
  const loanBatches = c.loanBatches.map(recalcBatch);
  const totalPenalty = loanBatches.reduce((s, b) => s + b.totalPenalty, 0);
  const overdueCount = loanBatches.reduce((s, b) => s + b.overdueCount, 0);
  const paidCount = loanBatches.reduce((s, b) => s + b.paidCount, 0);
  const totalInstallments = loanBatches.reduce((s, b) => s + b.installments.length, 0);
  return {
    ...c,
    loanBatches,
    totalPenalty,
    overdueCount,
    paidCount,
    totalInstallments,
    progress: totalInstallments > 0 ? Math.round((paidCount / totalInstallments) * 100) : 0,
  };
}

export function DataProvider({ children }) {
  const [customers, setCustomers] = useState(() => {
    const saved = localStorage.getItem('bmoney_customers_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map(c => recalcCustomer(rehydrateCustomer(c)));
      } catch { return []; }
    }
    return [];
  });

  const persist = (list) => {
    localStorage.setItem('bmoney_customers_v2', JSON.stringify(list));
    return list;
  };

  const addCustomers = (newCustomers) => {
    setCustomers(prev => {
      const map = new Map(prev.map(c => [c.id, c]));
      newCustomers.forEach(c => map.set(c.id, c));
      return persist(Array.from(map.values()));
    });
  };

  /**
   * Update status of an installment in a specific batch.
   * When marking 'done': penalty becomes 0 (principal paid).
   * When undoing: recalculate penalty based on current date.
   */
  const updateInstallmentStatus = (customerId, batchIndex, installmentNo, newStatus) => {
    setCustomers(prev => {
      const updated = prev.map(c => {
        if (c.id !== customerId) return c;
        const loanBatches = c.loanBatches.map(b => {
          if (b.batchIndex !== batchIndex) return b;
          const installments = b.installments.map(inst => {
            if (inst.no !== installmentNo) return inst;
            // When marking done: no more penalty
            const penalty = newStatus === 'done' ? 0 : calcPenalty(inst.date, newStatus);
            const daysOverdue = newStatus === 'overdue' ? getDaysOverdue(inst.date) : 0;
            return {
              ...inst,
              status: newStatus,
              paidPrincipal: newStatus === 'done',
              penalty,
              daysOverdue,
              totalDue: inst.amount + penalty,
            };
          });
          return recalcBatch({ ...b, installments });
        });
        return recalcCustomer({ ...c, loanBatches });
      });
      return persist(updated);
    });
  };

  const clearData = () => {
    setCustomers([]);
    localStorage.removeItem('bmoney_customers_v2');
  };

  return (
    <DataContext.Provider value={{ customers, addCustomers, updateInstallmentStatus, clearData }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
