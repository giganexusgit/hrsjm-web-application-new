import type React from 'react';
import { Search, X, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { CAUSE_OPTIONS } from '../data/assistanceFixtures';

interface AssistanceSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  selectedUrgency: string;
  onUrgencyChange: (urgency: string) => void;
  onOpenFilterModal: () => void;
  hasActiveFilters?: boolean;
}

export const AssistanceSearchBar: React.FC<AssistanceSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedUrgency,
  onUrgencyChange,
  onOpenFilterModal,
  hasActiveFilters,
}) => {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4 w-full min-w-0">
      {/* Search Input */}
      <div className="relative w-full xl:max-w-md min-w-0 flex-1">
        <Search
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          placeholder="Search by name, ID, cause, city..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 pl-10 pr-9 text-xs sm:text-[13.5px] rounded-xl border border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011F39]/20 focus:border-[#011F39] transition-all box-border"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
            title="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Filter / Urgency / Actions: Clean 2x2 grid on mobile, wrap nicely on tablet & laptop */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full xl:w-auto min-w-0">
        {/* Cause Category Dropdown */}
        <div className="relative w-full sm:w-auto min-w-0">
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full sm:w-auto h-10 px-3 pr-8 text-xs sm:text-[13px] font-medium rounded-xl border border-slate-300 bg-white text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-[#011F39]/20 focus:border-[#011F39] transition-all appearance-none truncate"
          >
            <option value="ALL">All Causes</option>
            {CAUSE_OPTIONS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        {/* Urgency Selector */}
        <div className="relative w-full sm:w-auto min-w-0">
          <select
            value={selectedUrgency}
            onChange={(e) => onUrgencyChange(e.target.value)}
            className="w-full sm:w-auto h-10 px-3 pr-8 text-xs sm:text-[13px] font-medium rounded-xl border border-slate-300 bg-white text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-[#011F39]/20 focus:border-[#011F39] transition-all appearance-none truncate"
          >
            <option value="ALL">All Urgencies</option>
            <option value="CRITICAL">Critical Emergency</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium</option>
            <option value="NORMAL">Normal</option>
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        {/* Detailed Filters Modal Button */}
        <button
          type="button"
          onClick={onOpenFilterModal}
          className={`h-10 px-3.5 text-xs sm:text-[13px] font-medium rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 w-full sm:w-auto whitespace-nowrap ${
            hasActiveFilters
              ? 'border-[#011F39] bg-[#011F39]/5 text-[#011F39] font-bold'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal size={14} className={hasActiveFilters ? 'text-[#011F39]' : 'text-slate-500'} />
          <span>Filters</span>
          {hasActiveFilters && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#011F39] shrink-0" />
          )}
        </button>
      </div>
    </div>
  );
};
