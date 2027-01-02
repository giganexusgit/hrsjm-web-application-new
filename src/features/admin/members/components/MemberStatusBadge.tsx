import type React from 'react';
import type { MemberPaymentStatus, MemberStatus } from '../types/members.types';

interface MemberStatusBadgeProps {
  status: MemberStatus;
  size?: 'sm' | 'md';
}

export const MemberStatusBadge: React.FC<MemberStatusBadgeProps> = ({ status, size = 'md' }) => {
  let label = 'Active';
  let bg = '#E8F8EE';
  let color = '#00A859';
  let border = '#B7EB8F';

  switch (status) {
    case 'ACTIVE':
    case 'EXPIRING_SOON':
      label = 'Active';
      bg = '#E8F8EE';
      color = '#00A859';
      border = '#B7EB8F';
      break;
    case 'EXPIRED':
      label = 'Expired';
      bg = '#FEF3C7';
      color = '#B45309';
      border = '#FCD34D';
      break;
    case 'INACTIVE':
      label = 'Inactive';
      bg = '#FEF2F2';
      color = '#DC2626';
      border = '#FECACA';
      break;
    case 'PENDING':
      label = 'Pending';
      bg = '#EFF6FF';
      color = '#2563EB';
      border = '#BFDBFE';
      break;
  }

  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: isSmall ? '2px 8px' : '4px 10px',
        fontSize: isSmall ? '11px' : '12px',
        fontWeight: 600,
        borderRadius: '9999px',
        backgroundColor: bg,
        color: color,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: isSmall ? '5px' : '6px',
          height: isSmall ? '5px' : '6px',
          borderRadius: '50%',
          backgroundColor: color,
        }}
      />
      {label}
    </span>
  );
};

interface PaymentStatusBadgeProps {
  paymentStatus?: MemberPaymentStatus;
  size?: 'sm' | 'md';
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({
  paymentStatus = 'PAID',
  size = 'sm',
}) => {
  const isPaid = paymentStatus === 'PAID';
  const isExempt = paymentStatus === 'EXEMPT';
  const label = isPaid ? 'Paid' : isExempt ? 'Exempt' : 'Unpaid';
  const bg = isPaid ? '#ECFDF5' : isExempt ? '#F1F5F9' : '#FFF1F2';
  const color = isPaid ? '#047857' : isExempt ? '#475569' : '#BE123C';
  const border = isPaid ? '#A7F3D0' : isExempt ? '#CBD5E1' : '#FECDD3';
  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: isSmall ? '2px 7px' : '3px 9px',
        fontSize: isSmall ? '10.5px' : '11.5px',
        fontWeight: 700,
        borderRadius: '9999px',
        backgroundColor: bg,
        color,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
};
