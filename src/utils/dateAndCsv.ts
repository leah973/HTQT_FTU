// Mốc thời gian demo khớp ngày trình bày 26/12/2026
export const DEMO_TODAY = '2026-12-26';

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function daysUntil(dateStr: string, fromStr: string = DEMO_TODAY): number {
  const target = parseISODate(dateStr);
  const from = parseISODate(fromStr);
  const diffMs = target.getTime() - from.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactVND(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2).replace('.', ',')} tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${Math.round(amount / 1_000_000)} tr`;
  }
  return formatVND(amount);
}

export function computeEffectiveAgreementStatus(
  ngayHetHan: string,
  declaredStatus: string
): 'Còn hiệu lực' | 'Sắp hết hạn' | 'Hết hạn' | 'Đang đàm phán' {
  if (declaredStatus === 'Đang đàm phán') return 'Đang đàm phán';
  const remaining = daysUntil(ngayHetHan);
  if (remaining < 0) return 'Hết hạn';
  if (remaining <= 90) return 'Sắp hết hạn';
  return 'Còn hiệu lực';
}

// Công thức quy đổi tạm cho demo (sẽ xác nhận chính thức với Phòng QLĐT)
// Điểm gốc thang 10 -> thang 4.0 FTU
export function convertScore10To4(diemGoc: number): number {
  const clamped = Math.max(0, Math.min(10, diemGoc));
  if (clamped >= 8.5) return 4.0;
  if (clamped >= 8.0) return 3.5;
  if (clamped >= 7.0) return 3.0;
  if (clamped >= 6.5) return 2.5;
  if (clamped >= 5.5) return 2.0;
  if (clamped >= 5.0) return 1.5;
  if (clamped >= 4.0) return 1.0;
  return 0.0;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatRemainingLabel(days: number): string {
  if (days < 0) return `Quá hạn ${Math.abs(days)} ngày`;
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Còn 1 ngày';
  return `Còn ${days} ngày`;
}
