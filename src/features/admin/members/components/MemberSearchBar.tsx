import type React from 'react';
import { Search, X, SlidersHorizontal, ArrowUpDown, ChevronDown } from 'lucide-react';
import type { MemberSortOption, MembershipCategoryItem } from '../types/members.types';

interface MemberSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  categories: MembershipCategoryItem[];
  sortOption: MemberSortOption;
  onSortChange: (sort: MemberSortOption) => void;
  onOpenFilterModal: () => void;
  hasActiveFilters?: boolean;
}

export const MemberSearchBar: React.FC<MemberSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  sortOption,
  onSortChange,
  onOpenFilterModal,
  hasActiveFilters,
}) => {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4 w-full min-w-0">
      {/* Search Input */}
      <div className="relative w-full xl:flex-1 xl:max-w-md min-w-0">
        <Search
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          placeholder="Search by name, phone, email, ID..."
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

      {/* Filter / Sort / Actions: Clean 2x2 grid on mobile, wrap-safe row on tablet/laptop/desktop */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full xl:w-auto min-w-0">
        {/* Category Dropdown - Explicit bounded width prevents long option labels from overlapping Sort */}
        <div className="relative w-full sm:w-[190px] md:w-[210px] shrink-0 min-w-0">
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full h-10 pl-3 pr-8 text-xs sm:text-[13px] font-medium rounded-xl border border-slate-300 bg-white text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-[#011F39]/20 focus:border-[#011F39] transition-all appearance-none truncate box-border"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        {/* Sort Selector */}
        <div className="relative w-full sm:w-[158px] shrink-0 min-w-0">
          <select
            value={sortOption}
            onChange={(e) => onSortChange(e.target.value as MemberSortOption)}
            className="w-full h-10 pl-8 pr-8 text-xs sm:text-[13px] font-medium rounded-xl border border-slate-300 bg-white text-slate-700 outline-none cursor-pointer focus:ring-2 focus:ring-[#011F39]/20 focus:border-[#011F39] transition-all appearance-none truncate box-border"
          >
            <option value="default">Sort: Default</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="joined_desc">Newest Joined</option>
            <option value="expiry_asc">Expiry (Earliest)</option>
          </select>
          <ArrowUpDown
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
          />
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        {/* Detailed Filters Modal Button */}
        <button
          type="button"
          onClick={onOpenFilterModal}
          className={`h-10 px-3.5 text-xs sm:text-[13px] font-medium rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 w-full sm:w-auto shrink-0 whitespace-nowrap ${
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
