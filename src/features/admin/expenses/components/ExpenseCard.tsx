import type React from 'react';
import { FileText, ChevronRight, Building, CreditCard, Smartphone, Banknote } from 'lucide-react';
import type { ExpenseEntryItem } from '../types/expenses.types';
import { formatINR } from '../types/expenses.types';

export const ExpenseListHeader: React.FC = () => {
  return (
    <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3.5 bg-[#FAF7F0] border-b border-[#DCE4EC] text-[11px] font-bold text-[#06294D] uppercase tracking-[0.06em] items-center">
      <div className="col-span-2 whitespace-nowrap">Voucher &amp; Date</div>
      <div className="col-span-2 whitespace-nowrap">Expense Account</div>
      <div className="col-span-3 whitespace-nowrap">Payee &amp; Reference</div>
      <div className="col-span-1 whitespace-nowrap">Source</div>
      <div className="col-span-2 text-center whitespace-nowrap">Status</div>
      <div className="col-span-1 text-right whitespace-nowrap">Amount</div>
      <div className="col-span-1 text-right whitespace-nowrap">Action</div>
    </div>
  );
};

export const ExpenseCard: React.FC<{
  voucher: ExpenseEntryItem;
  onPress: (voucher: ExpenseEntryItem) => void;
}> = ({ voucher, onPress }) => {
  const isCancelled = voucher.status === 'CANCELLED';
  const isPosted = voucher.status === 'POSTED';
  const accountName = voucher.expense_account?.account_name || 'Expense Account';
  const accountCode = voucher.expense_account?.account_code || '5000';

  // Only vouchers originating specifically from the Web App receive the Web App tag
  const isWebApp = Boolean(
    voucher.reference_number?.toUpperCase().startsWith('WEB-APP') ||
    voucher.description?.includes('[Source: Web App]')
  );

  const formatDate = (isoStr: string): string => {
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return '28 Sep 2026';
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '28 Sep 2026';
    }
  };

  // Resolve source display according to payment method chosen
  const getSourceDisplay = () => {
    const method = String(voucher.payment_method || '').toUpperCase();
    if (method === 'UPI') {
      return {
        label: 'UPI',
        icon: <Smartphone size={12} className="text-[#07294E] shrink-0" />,
      };
    }
    if (method === 'CASH') {
      return {
        label: 'Cash',
        icon: <Banknote size={12} className="text-[#07294E] shrink-0" />,
      };
    }
    if (method === 'BANK_TRANSFER') {
      return {
        label: 'Bank Transfer',
        icon: <Building size={12} className="text-[#07294E] shrink-0" />,
      };
    }
    if (method === 'CARD') {
      return {
        label: 'Card',
        icon: <CreditCard size={12} className="text-[#07294E] shrink-0" />,
      };
    }
    if (method === 'CHEQUE') {
      return {
        label: 'Cheque',
        icon: <Building size={12} className="text-[#07294E] shrink-0" />,
      };
    }
    return {
      label: voucher.paid_from_account?.account_name || 'Bank',
      icon: <Building size={12} className="text-[#07294E] shrink-0" />,
    };
  };

  const sourceInfo = getSourceDisplay();

  return (
    <div
      onClick={() => onPress(voucher)}
      className={`group border-b border-[#EDF2F7] last:border-b-0 hover:bg-[#FAF7F0]/60 transition-all cursor-pointer text-xs w-full min-w-0 ${
        isCancelled ? 'bg-slate-50/70' : 'bg-white'
      }`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onPress(voucher);
      }}
    >
      {/* ── Mobile Card View (< lg) ── */}
      <div className="block lg:hidden p-4 sm:p-5 w-full min-w-0 box-border">
        {/* Row 1: Voucher & Date on Left, Amount on Right */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EDF2F7] border border-[#DBE5EE] text-[#07294E] flex items-center justify-center shrink-0 group-hover:bg-[#FAF7F0] group-hover:border-[#DCE4EC] transition-colors">
              <FileText size={16} />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className={`font-mono text-xs font-bold transition-colors truncate ${
                  isCancelled
                    ? 'text-slate-400 line-through'
                    : 'text-[#07294E] group-hover:text-[#C9971A]'
                }`}
              >
                {voucher.voucher_number}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {formatDate(voucher.expense_date)}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className={`font-mono font-bold text-base ${
                isCancelled ? 'text-slate-400 line-through' : 'text-[#07294E]'
              }`}
            >
              {formatINR(voucher.amount)}
            </div>
          </div>
        </div>

        {/* Row 2: Account Name & Category */}
        <div className="mb-2 min-w-0">
          <div className="font-semibold text-xs text-[#07294E] leading-snug truncate" title={accountName}>
            {accountName}
          </div>
          <div className="text-[11px] text-slate-500">
            Code: {accountCode}
          </div>
        </div>

        {/* Row 3: Payee & Reference */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 mb-3 min-w-0">
          <span className="truncate">
            Paid to <strong className="text-[#07294E] font-semibold">{voucher.paid_to}</strong>
          </span>
          {isWebApp && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FF] text-[#0369A1] border border-[#BAE6FD] shrink-0"
              title="Created via Web App"
            >
              💻 Web App
            </span>
          )}
          {voucher.reference_number ? (
            <>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-[11px] text-slate-500 truncate max-w-[200px]" title={voucher.reference_number}>
                Ref: {voucher.reference_number}
              </span>
            </>
          ) : voucher.description ? (
            <>
              <span className="text-slate-300">·</span>
              <span className="text-[11px] text-slate-500 truncate max-w-[200px]" title={voucher.description}>
                {voucher.description}
              </span>
            </>
          ) : null}
        </div>

        {/* Row 4: Badges (Source & Status) + Navigation Chevron */}
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#EDF2F7] border border-[#DBE5EE] text-[#07294E]">
              {sourceInfo.icon}
              <span className="truncate max-w-[120px]">{sourceInfo.label}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${
                isCancelled
                  ? 'bg-rose-50 text-rose-700 border-rose-200 line-through'
                  : isPosted
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-[#FAF7F0] text-[#07294E] border-[#DCE4EC]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isCancelled
                    ? 'bg-rose-500'
                    : isPosted
                    ? 'bg-emerald-600'
                    : 'bg-amber-500'
                }`}
              />
              <span>{voucher.status}</span>
            </span>
          </div>

          <div className="w-7 h-7 rounded-lg bg-[#FAF7F0] text-slate-400 group-hover:bg-[#07294E] group-hover:text-white border border-[#DCE4EC] group-hover:border-[#07294E] flex items-center justify-center transition-colors shrink-0">
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      {/* ── Desktop Table Grid (>= lg) ── */}
      <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3.5 items-center w-full min-w-0">
        {/* Col 1: Voucher & Date (col-span-2) */}
        <div className="col-span-2 flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EDF2F7] border border-[#DBE5EE] text-[#07294E] flex items-center justify-center shrink-0 group-hover:bg-[#FAF7F0] group-hover:border-[#DCE4EC] transition-colors">
            <FileText size={16} />
          </div>
          <div className="flex flex-col min-w-0">
            <span
              className={`font-mono text-xs font-bold transition-colors truncate ${
                isCancelled
                  ? 'text-slate-400 line-through'
                  : 'text-[#07294E] group-hover:text-[#C9971A]'
              }`}
            >
              {voucher.voucher_number}
            </span>
            <span className="text-[11px] text-[#718096] font-medium">
              {formatDate(voucher.expense_date)}
            </span>
          </div>
        </div>

        {/* Col 2: Expense Account & Category (col-span-2) */}
        <div className="col-span-2 flex flex-col min-w-0">
          <span className="font-semibold text-xs text-[#07294E] truncate" title={accountName}>
            {accountName}
          </span>
          <span className="text-[11px] text-[#718096] truncate">
            Code: {accountCode}
          </span>
        </div>

        {/* Col 3: Payee & Reference (col-span-3) */}
        <div className="col-span-3 flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs text-[#34516D] truncate" title={voucher.paid_to}>
              Paid to <strong className="text-[#07294E] font-semibold">{voucher.paid_to}</strong>
            </span>
            {isWebApp && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#EBF5FF] text-[#0369A1] border border-[#BAE6FD] shrink-0"
                title="Created via Web App"
              >
                💻 Web App
              </span>
            )}
          </div>
          {voucher.reference_number ? (
            <span className="text-[11px] text-[#718096] font-mono truncate" title={voucher.reference_number}>
              Ref: {voucher.reference_number}
            </span>
          ) : voucher.description ? (
            <span className="text-[11px] text-[#718096] truncate" title={voucher.description}>
              {voucher.description}
            </span>
          ) : (
            <span className="text-[11px] text-slate-300">—</span>
          )}
        </div>

        {/* Col 4: Payment Source (col-span-1) */}
        <div className="col-span-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#EDF2F7] border border-[#DBE5EE] text-[#07294E] max-w-full">
            {sourceInfo.icon}
            <span className="truncate" title={sourceInfo.label}>{sourceInfo.label}</span>
          </span>
        </div>

        {/* Col 5: Status (col-span-2 text-center) */}
        <div className="col-span-2 flex items-center justify-center">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap ${
              isCancelled
                ? 'bg-rose-50 text-rose-700 border-rose-200 line-through'
                : isPosted
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-[#FAF7F0] text-[#07294E] border-[#DCE4EC]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isCancelled
                  ? 'bg-rose-500'
                  : isPosted
                  ? 'bg-emerald-600'
                  : 'bg-amber-500'
              }`}
            />
            <span>{voucher.status}</span>
          </span>
        </div>

        {/* Col 6: Amount (col-span-1 text-right) */}
        <div className="col-span-1 text-right whitespace-nowrap min-w-0">
          <span
            className={`font-sans tabular-nums font-extrabold text-[13.5px] ${
              isCancelled
                ? 'text-slate-400 line-through'
                : 'text-[#011F39]'
            }`}
          >
            {formatINR(voucher.amount)}
          </span>
        </div>

        {/* Col 7: Action (col-span-1 text-right) */}
        <div className="col-span-1 flex items-center justify-end whitespace-nowrap">
          <div className="w-8 h-8 rounded-lg bg-[#EDF2F7] group-hover:bg-[#06294D] text-[#06294D] group-hover:text-white border border-[#DBE5EE] group-hover:border-[#06294D] flex items-center justify-center transition-colors shrink-0">
            <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
};
