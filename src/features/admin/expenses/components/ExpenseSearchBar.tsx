import type React from 'react';
import { Search, RotateCcw, X, Filter, CreditCard } from 'lucide-react';
import { OFFICIAL_EXPENSE_TYPES } from '../data/expensesFixtures';

interface ExpenseSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  activeMethod?: string;
  onMethodChange?: (method: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onRecordExpense?: () => void;
  totalFilteredCount?: number;
}

export const ExpenseSearchBar: React.FC<ExpenseSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  activeMethod = 'ALL',
  onMethodChange,
  hasActiveFilters,
  onResetFilters,
  totalFilteredCount,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '14px 20px',
        borderBottom: '1px solid #EDF2F7',
      }}
    >
      {/* Search Input Box */}
      <div
        style={{
          position: 'relative',
          flex: '1 1 280px',
          maxWidth: '420px',
        }}
      >
        <Search
          size={17}
          color="#9CA3AF"
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by Voucher ID, payee, description, reference..."
          style={{
            width: '100%',
            padding: '9px 36px 9px 38px',
            fontSize: '13px',
            borderRadius: '8px',
            border: '1px solid #D1D5DB',
            outline: 'none',
            backgroundColor: '#FFFFFF',
            boxSizing: 'border-box',
          }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#9CA3AF',
              padding: '2px',
            }}
            title="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Filter Selects & Controls Group */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        {/* Payment Method Dropdown */}
        {onMethodChange && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <CreditCard
              size={14}
              color="#6B7280"
              style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }}
            />
            <select
              value={activeMethod}
              onChange={(e) => onMethodChange(e.target.value)}
              style={{
                padding: '9px 12px 9px 32px',
                fontSize: '13px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                outline: 'none',
                cursor: 'pointer',
              }}
              aria-label="Filter by Payment Method"
            >
              <option value="ALL">All Payment Methods</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI Transfer</option>
              <option value="CHEQUE">Cheque</option>
              <option value="CARD">Debit / Credit Card</option>
            </select>
          </div>
        )}

        {/* Category Dropdown */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Filter
            size={14}
            color="#6B7280"
            style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            style={{
              padding: '9px 12px 9px 32px',
              fontSize: '13px',
              borderRadius: '8px',
              border: '1px solid #D1D5DB',
              backgroundColor: '#FFFFFF',
              color: '#374151',
              outline: 'none',
              cursor: 'pointer',
              maxWidth: '260px',
            }}
            aria-label="Filter by Expense Category"
          >
            <option value="ALL">All Expense Accounts</option>
            {OFFICIAL_EXPENSE_TYPES.map((t) => (
              <option key={t.code} value={t.code}>
                {t.code} — {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Reset Filters */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 12px',
              fontSize: '13px',
              fontWeight: 500,
              borderRadius: '8px',
              border: '1px solid #D1D5DB',
              backgroundColor: '#F3F4F6',
              color: '#374151',
              cursor: 'pointer',
            }}
            title="Reset all filters"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}

        {typeof totalFilteredCount === 'number' && (
          <div
            style={{
              fontSize: '12px',
              color: '#475569',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              padding: '7px 12px',
              whiteSpace: 'nowrap',
            }}
          >
            Showing <strong style={{ color: '#06294D' }}>{totalFilteredCount}</strong>{' '}
            {totalFilteredCount === 1 ? 'voucher' : 'vouchers'}
          </div>
        )}
      </div>
    </div>
  );
};
