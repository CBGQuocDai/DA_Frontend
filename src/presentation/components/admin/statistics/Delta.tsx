import React from 'react';

interface DeltaProps {
  value: number;
  format: (abs: number) => string;
  /** Tên kỳ được đem ra so sánh, vd: "so với tháng 10" */
  suffix?: string;
  /** Cỡ chữ; màu sắc đi theo chiều tăng/giảm */
  className?: string;
}

/** Mức thay đổi có dấu so với một kỳ: xanh khi tăng, đỏ khi giảm (mọi số liệu ở đây đều càng cao càng tốt). */
export const Delta: React.FC<DeltaProps> = ({ value, format, suffix, className = 'text-xs' }) => {
  if (value === 0) {
    return <span className={`${className} text-text-muted`}>Không đổi{suffix && ` ${suffix}`}</span>;
  }
  const up = value > 0;
  return (
    <span className={`${className} font-medium tabular-nums ${up ? 'text-success' : 'text-error'}`}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? 'Tăng' : 'Giảm'}</span> {format(Math.abs(value))}
      {suffix && <span className="font-normal text-text-muted"> {suffix}</span>}
    </span>
  );
};
