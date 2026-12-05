import type React from 'react';
import { Search, X, SlidersHorizontal, RotateCcw } from 'lucide-react';

interface ReceiptSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeSource: string;
  onSourceChange: (source: string) => void;
  sourceCounts: {
    ALL: number;
    WEBSITE: number;
    WEB_APP: number;
    APPLICATION: number;
  };
  activeMethod: string;
  onMethodChange: (method: string) => void;
  methodCounts: {
    ALL: number;
    UPI: number;
    BANK: number;
    CASH: number;
    CHEQUE: number;
    CARD: number;
  };
  activeStatus: string;
  onStatusChange: (status: string) => void;
  onOpenFilterModal: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  hasAdvancedDateOrAmount: boolean;
  totalFilteredCount?: number;
}

export const ReceiptSearchBar: React.FC<ReceiptSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  activeSource,
  onSourceChange,
  sourceCounts,
  activeMethod,
  onMethodChange,
  methodCounts,
  activeStatus,
  onStatusChange,
  onOpenFilterModal,
  onResetFilters,
  hasActiveFilters,
  hasAdvancedDateOrAmount,
  totalFilteredCount,
}) => {
  return (
    <div className="bg-white px-4 py-3 border-b border-[#DCE4EC] flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-w-0 w-full">
      {/* Search Input */}
      <div className="relative flex-1 min-w-0 xl:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#718096] pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search voucher, payer, phone, cause or ref..."
          className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#DBE5EE] text-xs text-[#0B2F52] placeholder-[#718096] bg-[#F8FAFC] hover:bg-white focus:bg-white focus:outline-none focus:border-[#06294D] focus:ring-1 focus:ring-[#06294D] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            title="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Inline Compact Dropdown Filters & Actions */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {/* Channel Select */}
        <select
          value={activeSource}
          onChange={(e) => onSourceChange(e.target.value)}
          aria-label="Filter by origin channel"
          className="h-9 px-2.5 rounded-lg border border-[#DBE5EE] bg-white text-xs font-medium text-[#0B2F52] hover:border-slate-300 focus:outline-none focus:border-[#06294D] cursor-pointer"
        >
          <option value="ALL">Channel: All ({sourceCounts.ALL})</option>
          <option value="WEBSITE">Website Portal ({sourceCounts.WEBSITE})</option>
          <option value="WEB_APP">Web Application ({sourceCounts.WEB_APP})</option>
          <option value="APPLICATION">Mobile App ({sourceCounts.APPLICATION})</option>
        </select>

        {/* Payment Method Select */}
        <select
          value={activeMethod}
          onChange={(e) => onMethodChange(e.target.value)}
          aria-label="Filter by payment method"
          className="h-9 px-2.5 rounded-lg border border-[#DBE5EE] bg-white text-xs font-medium text-[#0B2F52] hover:border-slate-300 focus:outline-none focus:border-[#06294D] cursor-pointer"
        >
          <option value="ALL">Method: All ({methodCounts.ALL})</option>
          <option value="UPI">UPI / Cashfree ({methodCounts.UPI})</option>
          <option value="BANK">Bank Transfer ({methodCounts.BANK})</option>
          <option value="CASH">Cash in Hand ({methodCounts.CASH})</option>
          <option value="CHEQUE">Cheque / DD ({methodCounts.CHEQUE})</option>
          <option value="CARD">Card ({methodCounts.CARD})</option>
        </select>

        {/* Voucher Status Select */}
        <select
          value={activeStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label="Filter by voucher status"
          className="h-9 px-2.5 rounded-lg border border-[#DBE5EE] bg-white text-xs font-medium text-[#0B2F52] hover:border-slate-300 focus:outline-none focus:border-[#06294D] cursor-pointer"
        >
          <option value="ALL">Status: All</option>
          <option value="POSTED">Received / Posted</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        {/* Advanced Filters (Date & Amount Range) */}
        <button
          type="button"
          onClick={onOpenFilterModal}
          className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg border transition cursor-pointer whitespace-nowrap ${
            hasAdvancedDateOrAmount
              ? 'bg-[#06294D] text-[#FAD465] border-[#06294D]'
              : 'bg-[#F8FAFC] hover:bg-[#EDF2F7] text-[#06294D] border-[#DBE5EE]'
          }`}
          title="Filter by date range and amount"
        >
          <SlidersHorizontal size={13} />
          <span>More Filters</span>
          {hasAdvancedDateOrAmount && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#FAD465]" />
          )}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 h-9 px-2.5 text-xs font-semibold rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition cursor-pointer whitespace-nowrap"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}

        {typeof totalFilteredCount === 'number' && (
          <span className="text-xs text-[#64748B] font-medium ml-auto xl:ml-1 pl-1 whitespace-nowrap">
            Showing <strong className="text-[#0B2F52] tabular-nums">{totalFilteredCount}</strong>
          </span>
        )}
      </div>
    </div>
  );
};
