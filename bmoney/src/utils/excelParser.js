import * as XLSX from 'xlsx';

const DAILY_PENALTY = 50000;

/**
 * Parse installment string: "1(06/10/2025)" → { no: 1, date: Date }
 */
export function parseInstallmentInfo(str) {
  if (!str) return null;
  const match = String(str).match(/^(\d+)\((\d{2})\/(\d{2})\/(\d{4})\)$/);
  if (!match) return null;
  const [, no, day, month, year] = match;
  return {
    no: parseInt(no, 10),
    date: new Date(parseInt(year), parseInt(month) - 1, parseInt(day)),
  };
}

/**
 * Convert Excel serial date OR "DD/MM/YYYY" string to JS Date
 */
function toDate(val) {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    // DD/MM/YYYY
    const m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return new Date(parseInt(m[3]), parseInt(m[2]) - 1, parseInt(m[1]));
  }
  if (typeof val === 'number') {
    // Excel serial date (days since 1900-01-01, with leap year bug)
    const utcDays = Math.floor(val - 25569);
    return new Date(utcDays * 86400 * 1000);
  }
  return null;
}

/**
 * Parse money string like "15.000.000" or number → integer
 */
export function parseMoney(val) {
  if (typeof val === 'number') return Math.round(val);
  if (typeof val === 'string') {
    return parseInt(val.replace(/\./g, '').replace(/,/g, '').replace(/\s/g, ''), 10) || 0;
  }
  return 0;
}

/**
 * Format VND currency
 */
export function formatVND(amount) {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

/**
 * Calculate overdue penalty: DAILY_PENALTY per day from dueDate to today
 * Returns 0 if already paid (status === 'done')
 */
export function calcPenalty(dueDate, status) {
  if (status === 'done') return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  if (due >= today) return 0;
  const diffDays = Math.floor((today - due) / (1000 * 60 * 60 * 24));
  return diffDays * DAILY_PENALTY;
}

/**
 * Get days overdue (positive = past, negative = future)
 */
export function getDaysOverdue(dueDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return Math.floor((today - due) / (1000 * 60 * 60 * 24));
}

/**
 * Parse a single loan batch from a block of rows.
 * headerRow: the row containing loan info (amount, months, date, monthly payment)
 * installmentRows: subsequent rows with installment data
 */
function parseLoanBatch(headerRow, installmentRows, batchIndex) {
  const loanAmount = parseMoney(headerRow[7]);
  const monthsStr = String(headerRow[8] || '').replace(/[^0-9]/g, '');
  const loanDate = toDate(headerRow[9]);
  const monthlyPayment = typeof headerRow[10] === 'number'
    ? headerRow[10]
    : parseMoney(headerRow[10]);

  const installments = [];
  for (const row of installmentRows) {
    const installmentStr = row[11];
    const statusRaw = String(row[12] || '').toLowerCase().trim();
    const amountOnRow = typeof row[10] === 'number' && row[10] > 0 ? row[10] : null;

    if (!installmentStr) continue;
    const info = parseInstallmentInfo(installmentStr);
    if (!info) continue;

    const amount = amountOnRow || monthlyPayment;

    // Determine initial status
    let status = 'upcoming';
    if (statusRaw === 'done') {
      status = 'done';
    } else {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const dueDate = new Date(info.date); dueDate.setHours(0, 0, 0, 0);
      status = dueDate < today ? 'overdue' : 'upcoming';
    }

    const penalty = calcPenalty(info.date, status);
    const daysOverdue = status === 'overdue' ? getDaysOverdue(info.date) : 0;

    installments.push({
      no: info.no,
      date: info.date,
      status,
      paidPrincipal: status === 'done', // principal paid flag
      amount,        // monthly principal amount
      penalty,       // late penalty
      daysOverdue,
      totalDue: amount + penalty,
    });
  }

  const paidCount = installments.filter(i => i.status === 'done').length;
  const overdueCount = installments.filter(i => i.status === 'overdue').length;
  const totalPenalty = installments.reduce((s, i) => s + i.penalty, 0);

  return {
    batchIndex,
    loanAmount,
    months: parseInt(monthsStr) || installments.length,
    loanDate,
    monthlyPayment,
    installments,
    paidCount,
    overdueCount,
    totalPenalty,
    progress: installments.length > 0 ? Math.round((paidCount / installments.length) * 100) : 0,
    isComplete: installments.length > 0 && paidCount === installments.length,
  };
}

/**
 * Main Excel parser.
 * Detects multiple loan batches within a single customer sheet.
 * A new batch starts when a row has a non-empty value in col[7] (loan amount).
 */
export async function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const customers = [];

        for (const sheetName of workbook.SheetNames) {
          const ws = workbook.Sheets[sheetName];
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

          // Find header row (row 0) and data rows
          if (rows.length < 2) continue;

          const headerRow = rows[0]; // column titles
          // Customer info is in the FIRST data row
          const infoRow = rows[1];

          if (!infoRow || !infoRow[0]) continue;

          const name = String(infoRow[0] || '').trim();
          const birthYear = infoRow[1] || '';
          const address = String(infoRow[2] || '').trim();
          const cccd = String(infoRow[3] || '').trim();
          const phone = String(infoRow[6] || '').trim();
          const signature = String(infoRow[13] || '').trim();
          const receiverBank = String(infoRow[14] || '').trim();

          if (!name) continue;

          // Scan all data rows (from row index 1) to find batch headers and installments
          const dataRows = rows.slice(1); // skip column header row

          // Split into batches: a row is a "batch header" if it has col[7] non-empty (loan amount)
          const batches = [];
          let currentBatchHeader = null;
          let currentBatchRows = [];

          for (const row of dataRows) {
            const hasLoanAmount = row[7] !== '' && row[7] !== null;
            const hasInstallment = row[11] && parseInstallmentInfo(String(row[11]));

            if (hasLoanAmount) {
              // Save previous batch
              if (currentBatchHeader) {
                batches.push({ header: currentBatchHeader, rows: currentBatchRows });
              }
              currentBatchHeader = row;
              currentBatchRows = [];
            } else if (hasInstallment && currentBatchHeader) {
              currentBatchRows.push(row);
            }
          }
          // Save last batch
          if (currentBatchHeader) {
            batches.push({ header: currentBatchHeader, rows: currentBatchRows });
          }

          if (batches.length === 0) continue;

          // Parse each batch
          const loanBatches = batches.map((b, idx) =>
            parseLoanBatch(b.header, b.rows, idx + 1)
          );

          // Aggregate totals
          const totalLoan = loanBatches.reduce((s, b) => s + b.loanAmount, 0);
          const totalPenalty = loanBatches.reduce((s, b) => s + b.totalPenalty, 0);
          const overdueCount = loanBatches.reduce((s, b) => s + b.overdueCount, 0);
          const totalInstallments = loanBatches.reduce((s, b) => s + b.installments.length, 0);
          const paidCount = loanBatches.reduce((s, b) => s + b.paidCount, 0);

          customers.push({
            id: cccd || name,
            name,
            birthYear,
            address,
            cccd,
            phone,
            signature,
            receiverBank,
            loanBatches,
            // Aggregate fields for card display
            loanAmount: totalLoan,
            totalPenalty,
            overdueCount,
            totalInstallments,
            paidCount,
            progress: totalInstallments > 0 ? Math.round((paidCount / totalInstallments) * 100) : 0,
          });
        }

        resolve(customers);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
