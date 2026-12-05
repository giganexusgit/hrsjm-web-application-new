import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Check, X } from 'lucide-react';

export interface DashboardDateRange {
  presetId: string;
  label: string;
  /** Inclusive YYYY-MM-DD start date, or null for unbounded */
  startDate: string | null;
  /** Inclusive YYYY-MM-DD end date, or null for unbounded */
  endDate: string | null;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const toYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (ymd: string): string => {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1]} ${y}`;
};

/**
 * Checks whether a given ISO/date value falls within the selected DashboardDateRange.
 * Returns true when no range is set (`All Time`).
 */
export const isDateInRange = (
  dateInput: string | Date | null | undefined,
  range?: DashboardDateRange | null
): boolean => {
  if (!range || (!range.startDate && !range.endDate)) return true;
  if (!dateInput) return false;
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(parsed.getTime())) return false;

  const targetYmd = toYMD(parsed);
  if (range.startDate && targetYmd < range.startDate) return false;
  if (range.endDate && targetYmd > range.endDate) return false;
  return true;
};

interface DashboardCalendarPickerProps {
  value: DashboardDateRange;
  onChange: (nextRange: DashboardDateRange) => void;
}

export const DashboardCalendarPicker: React.FC<DashboardCalendarPickerProps> = ({
  value,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(() => {
    if (value.endDate) return Number(value.endDate.split('-')[0]) || now.getFullYear();
    return now.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState<number>(() => {
    if (value.endDate) return (Number(value.endDate.split('-')[1]) || now.getMonth() + 1) - 1;
    return now.getMonth();
  });

  // Draft range while picking two dates on the calendar
  const [draftStart, setDraftStart] = useState<string | null>(value.startDate);
  const [draftEnd, setDraftEnd] = useState<string | null>(value.endDate);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  useEffect(() => {
    setDraftStart(value.startDate);
    setDraftEnd(value.endDate);
  }, [value.startDate, value.endDate]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const presets = useMemo<DashboardDateRange[]>(() => {
    const today = new Date();
    const todayStr = toYMD(today);

    const d7 = new Date(today);
    d7.setDate(today.getDate() - 6);

    const d30 = new Date(today);
    d30.setDate(today.getDate() - 29);

    const thisMonthStart = toYMD(new Date(today.getFullYear(), today.getMonth(), 1));
    const lastMonthStartDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEndDate = new Date(today.getFullYear(), today.getMonth(), 0);

    const fyStartYear = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
    const fmt = (y: number) => `${String(y).slice(-2)}-${String(y + 1).slice(-2)}`;

    return [
      { presetId: 'all', label: 'All Time', startDate: null, endDate: null },
      { presetId: 'today', label: 'Today', startDate: todayStr, endDate: todayStr },
      { presetId: '7d', label: 'Last 7 Days', startDate: toYMD(d7), endDate: todayStr },
      { presetId: '30d', label: 'Last 30 Days', startDate: toYMD(d30), endDate: todayStr },
      { presetId: 'this_month', label: 'This Month', startDate: thisMonthStart, endDate: todayStr },
      {
        presetId: 'last_month',
        label: 'Last Month',
        startDate: toYMD(lastMonthStartDate),
        endDate: toYMD(lastMonthEndDate),
      },
      {
        presetId: 'fy_current',
        label: `FY ${fmt(fyStartYear)}`,
        startDate: `${fyStartYear}-04-01`,
        endDate: `${fyStartYear + 1}-03-31`,
      },
      {
        presetId: 'fy_prev',
        label: `FY ${fmt(fyStartYear - 1)}`,
        startDate: `${fyStartYear - 1}-04-01`,
        endDate: `${fyStartYear}-03-31`,
      },
    ];
  }, []);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ ymd: string; day: number; inMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(viewYear, viewMonth - 1, d);
      cells.push({ ymd: toYMD(prevDate), day: d, inMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const curr = new Date(viewYear, viewMonth, d);
      cells.push({ ymd: toYMD(curr), day: d, inMonth: true });
    }

    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextDate = new Date(viewYear, viewMonth + 1, d);
      cells.push({ ymd: toYMD(nextDate), day: d, inMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (ymd: string) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(ymd);
      setDraftEnd(null);
      return;
    }

    if (ymd < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(ymd);
    } else {
      setDraftEnd(ymd);
    }
  };

  const handleApplyCustom = () => {
    if (!draftStart) {
      onChange(presets[0]);
      setOpen(false);
      return;
    }
    const finalEnd = draftEnd || draftStart;
    const label =
      draftStart === finalEnd
        ? formatDisplayDate(draftStart)
        : `${formatDisplayDate(draftStart)} – ${formatDisplayDate(finalEnd)}`;

    onChange({
      presetId: 'custom',
      label,
      startDate: draftStart,
      endDate: finalEnd,
    });
    setOpen(false);
  };

  const handleSelectPreset = (preset: DashboardDateRange) => {
    setDraftStart(preset.startDate);
    setDraftEnd(preset.endDate);
    if (preset.endDate) {
      const [y, m] = preset.endDate.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
    onChange(preset);
    setOpen(false);
  };

  const todayYmd = toYMD(now);
  const previewEnd = draftStart && !draftEnd && hoverDate ? hoverDate : draftEnd;
  const rangeMin =
    draftStart && previewEnd ? (draftStart <= previewEnd ? draftStart : previewEnd) : draftStart;
  const rangeMax =
    draftStart && previewEnd ? (draftStart <= previewEnd ? previewEnd : draftStart) : draftStart;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EFF6FF] hover:bg-blue-100/80 border border-[#DBEAFE] text-[#1E3A8A] text-[13px] font-semibold transition-colors cursor-pointer"
        title="Filter dashboard by date or range"
      >
        <Calendar size={15} className="text-[#1E3A8A] shrink-0" />
        <span className="whitespace-nowrap">{value.label}</span>
        <ChevronDown size={14} className="text-[#1E3A8A] shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-[490px] max-w-[490px] bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
          <div className="flex flex-col sm:flex-row">
            {/* Quick Presets */}
            <div className="sm:w-40 bg-slate-50/80 border-b sm:border-b-0 sm:border-r border-slate-200/80 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
              <div className="hidden sm:block px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Quick Range
              </div>
              {presets.map((preset) => {
                const isActive = value.presetId === preset.presetId;
                return (
                  <button
                    key={preset.presetId}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`shrink-0 text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0B2F52] text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-200/60'
                    }`}
                  >
                    <span className="whitespace-nowrap">{preset.label}</span>
                    {isActive && <Check size={12} className="shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Monthly Calendar Grid */}
            <div className="flex-1 p-3.5">
              {/* Month Header */}
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-bold text-[#0B2F52]">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-center text-[11px] font-semibold text-slate-400 py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7 gap-y-1">
                {calendarDays.map((cell) => {
                  const isStart = rangeMin === cell.ymd;
                  const isEnd = rangeMax === cell.ymd;
                  const isEndpoint = isStart || isEnd;
                  const isInRange =
                    rangeMin && rangeMax && cell.ymd > rangeMin && cell.ymd < rangeMax;
                  const isToday = cell.ymd === todayYmd;

                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      onClick={() => handleDayClick(cell.ymd)}
                      onMouseEnter={() => setHoverDate(cell.ymd)}
                      onMouseLeave={() => setHoverDate(null)}
                      className={`h-8 text-xs font-medium flex items-center justify-center transition-colors cursor-pointer relative ${
                        isEndpoint
                          ? 'bg-[#0B2F52] text-white font-bold rounded-lg z-10'
                          : isInRange
                            ? 'bg-blue-50 text-[#0B2F52] font-semibold'
                            : cell.inMonth
                              ? 'text-slate-700 hover:bg-slate-100 rounded-lg'
                              : 'text-slate-300 hover:bg-slate-50 rounded-lg'
                      }`}
                    >
                      {cell.day}
                      {isToday && !isEndpoint && (
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#D97706]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  {draftStart
                    ? draftEnd && draftEnd !== draftStart
                      ? `${formatDisplayDate(draftStart)} – ${formatDisplayDate(draftEnd)}`
                      : formatDisplayDate(draftStart)
                    : 'All Time'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {value.presetId !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleSelectPreset(presets[0])}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <X size={12} />
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleApplyCustom}
                    className="px-3 py-1 rounded-lg bg-[#0B2F52] hover:bg-[#082440] text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
