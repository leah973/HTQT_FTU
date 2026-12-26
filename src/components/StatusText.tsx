import React from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'accent' | 'neutral';

const TONE_CLASS: Record<StatusTone, string> = {
  success: 'text-[#15803D]',
  warning: 'text-[#B45309]',
  danger: 'text-[#B91C1C]',
  accent: 'text-[#B81D24]',
  neutral: 'text-[#475569]',
};

// Hiển thị trạng thái dạng chữ thuần túy, rõ nghĩa (không dùng pill box, không dùng chấm trang trí)
export const StatusText: React.FC<{ label: string; tone?: StatusTone; className?: string }> = ({
  label,
  tone = 'neutral',
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center whitespace-nowrap font-medium text-[12.5px] ${TONE_CLASS[tone]} ${className}`}>
      {label}
    </span>
  );
};

export function agreementTone(status: string): StatusTone {
  if (status === 'Còn hiệu lực') return 'success';
  if (status === 'Sắp hết hạn') return 'warning';
  if (status === 'Hết hạn') return 'danger';
  return 'neutral';
}

export function applicationTone(status: string): StatusTone {
  if (status === 'Trúng tuyển') return 'success';
  if (status === 'Từ chối') return 'danger';
  if (status === 'Đang xét duyệt') return 'accent';
  if (status === 'Đang kiểm tra') return 'warning';
  return 'neutral';
}

export function creditTone(status: string): StatusTone {
  if (status === 'Đã duyệt') return 'success';
  if (status === 'Yêu cầu bổ sung') return 'danger';
  return 'warning';
}

export function delegationTone(status: string): StatusTone {
  if (status === 'Đã hoàn thành') return 'success';
  if (status === 'Đang diễn ra') return 'accent';
  if (status === 'Đã phê duyệt') return 'success';
  return 'neutral';
}

export function translationTone(status: string): StatusTone {
  if (status === 'Hoàn thành') return 'success';
  if (status === 'Đang dịch') return 'accent';
  return 'warning';
}

export function projectTone(status: string): StatusTone {
  if (status === 'Hoàn thành') return 'success';
  if (status === 'Đang triển khai') return 'accent';
  if (status === 'Tạm dừng') return 'warning';
  return 'neutral';
}
