import React, { useState } from 'react';
import type { DonutSegment } from '../data/dashboardDemoData';

interface StatusDonutChartProps {
  title: string;
  subtitle?: string;
  segments: DonutSegment[];
  centerLabel?: string;
}

/**
 * Pure SVG Donut Chart with interactive hover state, proportional progress bars,
 * and tabular numeric alignment. Used for Application Status & Complaint Resolution.
 */
export const StatusDonutChart: React.FC<StatusDonutChartProps> = ({
  title,
  subtitle,
  segments,
  centerLabel = 'Total',
}) => {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + s.count, 0);

  // SVG Donut geometry
  const size = 164;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Precompute segment dash offsets
  const computedSegments = segments.reduce<
    Array<DonutSegment & { percent: number; strokeDasharray: string; strokeDashoffset: number }>
  >((acc, seg) => {
    const percent = total > 0 ? seg.count / total : 0;
    const strokeDasharray = `${percent * circumference} ${circumference}`;
    const prevCumulative = acc.reduce((sum, item) => sum + item.percent, 0);
    const strokeDashoffset = -prevCumulative * circumference;
    acc.push({
      ...seg,
      percent,
      strokeDasharray,
      strokeDashoffset,
    });
    return acc;
  }, []);

  const hoveredSeg = hoveredLabel
    ? computedSegments.find((s) => s.label === hoveredLabel) ?? null
    : null;
  const centerValue = hoveredSeg ? hoveredSeg.count : total;
  const centerTitle = hoveredSeg ? hoveredSeg.label : centerLabel;
  const hoveredPercent = hoveredSeg && total > 0 ? Math.round(hoveredSeg.percent * 100) : null;

  return (
    <div
      style={styles.card}
      className="w-full min-w-0 p-5 sm:p-6 flex flex-col justify-between"
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-3 pb-3.5 mb-4 border-b border-slate-100">
        <div className="min-w-0">
          <h4 className="text-[15px] sm:text-base font-bold text-[#0B2F52] tracking-tight m-0 truncate">
            {title}
          </h4>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 mb-0 truncate">{subtitle}</p>
          )}
        </div>
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-[#0B2F52] tabular-nums">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0B2F52]/60" />
          {total} {centerLabel}
        </span>
      </div>

      {/* Main Content: Vertically centered Donut + Interactive Legend */}
      <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 w-full min-w-0 py-1">
        {/* SVG Donut */}
        <div className="relative w-[144px] h-[144px] sm:w-[164px] sm:h-[164px] shrink-0">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            style={{
              width: '100%',
              height: '100%',
              transform: 'rotate(-90deg)',
              display: 'block',
              overflow: 'visible',
            }}
          >
            {/* Background Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
              fill="none"
            />

            {/* Precomputed Segments */}
            {computedSegments.map((seg) => {
              if (seg.count === 0) return null;
              const isHovered = hoveredLabel === seg.label;
              const isDimmed = hoveredLabel !== null && !isHovered;
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={seg.color}
                  strokeWidth={isHovered ? strokeWidth + 3.5 : strokeWidth}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  fill="none"
                  strokeLinecap="butt"
                  className="cursor-pointer transition-all duration-200"
                  style={{ opacity: isDimmed ? 0.3 : 1 }}
                  onMouseEnter={() => setHoveredLabel(seg.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                />
              );
            })}
          </svg>

          {/* Donut Center Readout */}
          <div style={styles.centerText}>
            <span className="text-2xl sm:text-[26px] font-extrabold text-[#0B2F52] leading-none tabular-nums">
              {centerValue}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1 max-w-[86px] text-center truncate">
              {centerTitle}
            </span>
            {hoveredPercent !== null && hoveredSeg && (
              <span
                className="text-[10px] font-bold mt-0.5 tabular-nums"
                style={{ color: hoveredSeg.color }}
              >
                {hoveredPercent}%
              </span>
            )}
          </div>
        </div>

        {/* Interactive Legend */}
        <div className="flex flex-col gap-2.5 flex-1 w-full min-w-0">
          {computedSegments.map((seg) => {
            const displayPercent = total > 0 ? Math.round(seg.percent * 100) : 0;
            const isHovered = hoveredLabel === seg.label;
            const isDimmed = hoveredLabel !== null && !isHovered;
            return (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredLabel(seg.label)}
                onMouseLeave={() => setHoveredLabel(null)}
                className={`rounded-lg px-3 py-2 border transition-all duration-150 cursor-pointer ${
                  isHovered
                    ? 'bg-white border-slate-300 shadow-sm'
                    : 'bg-slate-50/70 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                }`}
                style={{ opacity: isDimmed ? 0.55 : 1 }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-xs"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-[13px] font-semibold text-[#1E3A5F] truncate">
                      {seg.label}
                    </span>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 tabular-nums">
                    <span className="text-[13px] font-bold text-[#0B2F52]">{seg.count}</span>
                    <span className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200/80 rounded px-1.5 py-0.5 min-w-[38px] text-center">
                      {displayPercent}%
                    </span>
                  </div>
                </div>
                {/* Proportional Mini Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden mt-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${displayPercent}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #DCE4EC',
    borderRadius: '14px',
    boxShadow: '0 2px 10px -3px rgba(1, 31, 57, 0.06)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
  centerText: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
};
