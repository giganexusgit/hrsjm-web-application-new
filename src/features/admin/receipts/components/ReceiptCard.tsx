import type React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Eye,
  XCircle,
  CreditCard,
  Building,
  Smartphone,
  Banknote,
  Globe,
  Laptop,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import type { ReceiptEntryItem } from '../types/receipts.types';
import { classifyReceipt } from '../utils/receiptClassification';
import { formatINR } from '../types/receipts.types';

export interface ReceiptCardProps {
  voucher: ReceiptEntryItem;
  onCancelVoucher?: (voucher: ReceiptEntryItem) => void;
}

const formatDate = (isoStr?: string | null): string => {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return (
      d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) +
      ' · ' +
      d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    );
  } catch {
    return isoStr;
  }
};

const getMethodIcon = (paymentMethod?: string | null) => {
  const m = String(paymentMethod || '').toUpperCase();
  if (m.includes('UPI') || m.includes('CASHFREE') || m.includes('ONLINE')) {
    return <Smartphone size={12} className="text-[#07294E] shrink-0" />;
  }
  if (m.includes('BANK') || m.includes('TRANSFER')) {
    return <Building size={12} className="text-[#07294E] shrink-0" />;
  }
  if (m.includes('CARD') || m.includes('DEBIT') || m.includes('CREDIT')) {
    return <CreditCard size={12} className="text-[#07294E] shrink-0" />;
  }
  if (m.includes('CHEQUE')) {
    return <FileText size={12} className="text-[#07294E] shrink-0" />;
  }
  return <Banknote size={12} className="text-[#07294E] shrink-0" />;
};

const getMethodLabel = (paymentMethod?: string | null): string => {
  const m = String(paymentMethod || '').toUpperCase();
  if (m.includes('UPI')) return 'UPI';
  if (m.includes('CASHFREE')) return 'Cashfree';
  if (m.includes('BANK') || m.includes('TRANSFER')) return 'Bank Transfer';
  if (m.includes('CARD') || m.includes('DEBIT') || m.includes('CREDIT')) return 'Card';
  if (m.includes('CHEQUE')) return 'Cheque / DD';
  if (m.includes('CASH')) return 'Cash in Hand';
  return paymentMethod || 'Online';
};

const getInitials = (name?: string | null): string => {
  if (!name) return 'HR';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export const ReceiptCard: React.FC<ReceiptCardProps> = ({ voucher, onCancelVoucher }) => {
  const navigate = useNavigate();
  const classified = classifyReceipt(voucher);
  const isCancelled = voucher.status === 'CANCELLED';

  const payerName = classified.payerName || voucher.received_from || 'Direct Contributor';
  const payerContact = classified.payerContact;
  const initials = getInitials(payerName);

  return (
    <tr
      onClick={() => navigate(`/admin/receipts/${voucher.id}`)}
      className={`group border-b border-[#EDF2F7] hover:bg-[#FAF7F0]/75 transition-colors cursor-pointer text-xs ${
        isCancelled ? 'bg-slate-50/70' : 'bg-white'
      }`}
    >
      {/* 1. Voucher No & Stream */}
      <td className="py-3.5 px-4 align-middle">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#EDF2F7] border border-[#DBE5EE] text-[#07294E] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#FFF9E6] group-hover:border-[#FDE68A] transition-colors">
            <FileText size={14} />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`font-mono text-xs font-bold tracking-tight whitespace-nowrap transition-colors ${
                  isCancelled
                    ? 'text-slate-400 line-through'
                    : 'text-[#06294D] group-hover:text-[#B45309]'
                }`}
              >
                {voucher.voucher_number}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap"
                style={{
                  backgroundColor: classified.badgeBg,
                  color: classified.badgeColor,
                  border: `1px solid ${classified.badgeBorder}`,
                }}
              >
                {classified.categoryLabel}
              </span>

              {classified.sourceBadgeText && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap"
                  style={{
                    backgroundColor: classified.sourceBadgeBg,
                    color: classified.sourceBadgeColor,
                    border: `1px solid ${classified.sourceBadgeBorder}`,
                  }}
                >
                  {classified.sourceKey === 'WEBSITE' ? (
                    <Globe size={9.5} className="shrink-0" />
                  ) : classified.sourceKey === 'WEB_APP' ? (
                    <Laptop size={9.5} className="shrink-0" />
                  ) : (
                    <Smartphone size={9.5} className="shrink-0" />
                  )}
                  <span>{classified.sourceLabel || classified.sourceBadgeText}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#64748B] font-medium flex-wrap">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Calendar size={10.5} className="text-[#94A3B8] shrink-0" />
                {formatDate(voucher.receipt_date || voucher.created_at)}
              </span>
            </div>

            {classified.sourceHighlightValue && (
              <div
                className="text-[11px] text-[#64748B] truncate"
                title={classified.sourceHighlightValue}
              >
                Purpose:{' '}
                <span className="font-semibold text-[#0B2F52]">
                  {classified.sourceHighlightValue}
                </span>
              </div>
            )}
          </div>
        </div>
      </td>

      {/* 2. Received From / Payer */}
      <td className="py-3.5 px-4 align-middle">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#06294D] text-[#FAD465] font-bold text-[10.5px] flex items-center justify-center shrink-0 mt-0.5">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-xs text-[#0B2F52] truncate" title={payerName}>
              {payerName}
            </div>
            {payerContact && (
              <div className="text-[11px] text-[#475569] truncate mt-0.5" title={payerContact}>
                {payerContact}
              </div>
            )}
            {voucher.reference_number && (
              <div
                className="text-[10px] font-mono text-[#64748B] truncate mt-0.5"
                title={voucher.reference_number}
              >
                Ref: {voucher.reference_number}
              </div>
            )}
          </div>
        </div>
      </td>

      {/* 3. Account Allocation */}
      <td className="py-3.5 px-4 align-middle">
        <div className="min-w-0">
          <div
            className="font-semibold text-xs text-[#0B2F52] truncate"
            title={voucher.income_account?.account_name || 'Donation Income'}
          >
            {voucher.income_account?.account_name || 'Donation Income'}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-1 truncate">
            <ArrowRight size={10} className="text-[#94A3B8] shrink-0" />
            <span className="text-[#475569] font-medium truncate">
              {voucher.received_in_account?.account_name || 'Bank Account'}
            </span>
          </div>
        </div>
      </td>

      {/* 4. Payment Method */}
      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#F8FAFC] text-[#06294D] border border-[#DBE5EE] whitespace-nowrap">
          {getMethodIcon(voucher.payment_method)}
          <span>{getMethodLabel(voucher.payment_method)}</span>
        </span>
      </td>

      {/* 5. Amount & Status */}
      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
        <div
          className={`font-sans tabular-nums font-extrabold text-[13.5px] ${
            isCancelled ? 'text-slate-400 line-through' : 'text-[#011F39]'
          }`}
        >
          {formatINR(voucher.amount)}
        </div>
        <div className="mt-1">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${
              isCancelled
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isCancelled ? 'bg-rose-500' : 'bg-emerald-600'
              }`}
            />
            <span>{isCancelled ? 'Cancelled' : 'Received'}</span>
          </span>
        </div>
      </td>

      {/* 6. Action */}
      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/admin/receipts/${voucher.id}`)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#EDF2F7] hover:bg-[#06294D] text-[#06294D] hover:text-white border border-[#DBE5EE] hover:border-[#06294D] text-[11px] font-semibold transition cursor-pointer"
            title="View Voucher Slip"
          >
            <Eye size={13} />
            <span>View Slip</span>
          </button>

          {!isCancelled && onCancelVoucher && (
            <button
              type="button"
              onClick={() => onCancelVoucher(voucher)}
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-[#DBE5EE] hover:border-rose-200 transition cursor-pointer"
              title="Void / Cancel Voucher"
            >
              <XCircle size={14} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};

export const ReceiptMobileCard: React.FC<ReceiptCardProps> = ({ voucher, onCancelVoucher }) => {
  const navigate = useNavigate();
  const classified = classifyReceipt(voucher);
  const isCancelled = voucher.status === 'CANCELLED';
  const payerName = classified.payerName || voucher.received_from || 'Direct Contributor';
  const initials = getInitials(payerName);

  return (
    <div
      onClick={() => navigate(`/admin/receipts/${voucher.id}`)}
      className={`p-4 border-b border-[#EDF2F7] last:border-b-0 space-y-3 cursor-pointer transition-colors hover:bg-[#FAF7F0]/60 ${
        isCancelled ? 'bg-slate-50/70' : 'bg-white'
      }`}
    >
      {/* Row 1: Voucher & Amount */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`font-mono text-xs font-bold ${
                isCancelled ? 'text-slate-400 line-through' : 'text-[#06294D]'
              }`}
            >
              {voucher.voucher_number}
            </span>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap"
              style={{
                backgroundColor: classified.badgeBg,
                color: classified.badgeColor,
                border: `1px solid ${classified.badgeBorder}`,
              }}
            >
              {classified.categoryLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] mt-1">
            <Calendar size={11} className="shrink-0" />
            <span>{formatDate(voucher.receipt_date || voucher.created_at)}</span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div
            className={`font-sans tabular-nums font-extrabold text-base ${
              isCancelled ? 'text-slate-400 line-through' : 'text-[#011F39]'
            }`}
          >
            {formatINR(voucher.amount)}
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border mt-1 ${
              isCancelled
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isCancelled ? 'bg-rose-500' : 'bg-emerald-600'
              }`}
            />
            {isCancelled ? 'Cancelled' : 'Received'}
          </span>
        </div>
      </div>

      {/* Row 2: Payer & Allocation */}
      <div className="bg-[#FAF7F0]/60 rounded-lg p-2.5 border border-[#EDF2F7] space-y-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-[#06294D] text-[#FAD465] font-bold text-[10px] flex items-center justify-center shrink-0">
            {initials}
          </div>
          <span className="font-bold text-xs text-[#0B2F52] truncate">{payerName}</span>
          {classified.payerContact && (
            <span className="text-[11px] text-[#64748B] truncate ml-auto">
              {classified.payerContact}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-[#475569] truncate">
          <span className="font-medium truncate">
            {voucher.income_account?.account_name || 'Donation Income'}
          </span>
          <ArrowRight size={10} className="shrink-0 text-[#94A3B8]" />
          <span className="truncate">
            {voucher.received_in_account?.account_name || 'Bank Account'}
          </span>
        </div>
      </div>

      {/* Row 3: Method, Channel & Quick Actions */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F8FAFC] text-[#06294D] border border-[#DBE5EE]">
            {getMethodIcon(voucher.payment_method)}
            <span>{getMethodLabel(voucher.payment_method)}</span>
          </span>
          {classified.sourceBadgeText && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded"
              style={{
                backgroundColor: classified.sourceBadgeBg,
                color: classified.sourceBadgeColor,
                border: `1px solid ${classified.sourceBadgeBorder}`,
              }}
            >
              {classified.sourceLabel || classified.sourceBadgeText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/admin/receipts/${voucher.id}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#06294D] text-[#FAD465] text-[11px] font-semibold cursor-pointer"
          >
            <Eye size={12} />
            <span>View Slip</span>
          </button>
          {!isCancelled && onCancelVoucher && (
            <button
              type="button"
              onClick={() => onCancelVoucher(voucher)}
              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
              title="Void / Cancel Voucher"
            >
              <XCircle size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
