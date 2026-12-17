import type { EventLifecycleStatus, EventListItem } from '../types/events.types';

export const IST_TIMEZONE = 'Asia/Kolkata';
export const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Builds an ISO-8601 UTC string from a YYYY-MM-DD date and HH:mm time anchored to IST (+05:30).
 */
export function buildIstIsoString(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim();
  const normalizedTime = cleanTime.length === 5 ? `${cleanTime}:00` : cleanTime;
  const parsed = new Date(`${cleanDate}T${normalizedTime}+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
}

/**
 * Converts an ISO timestamp into YYYY-MM-DD and HH:mm in Asia/Kolkata (IST).
 */
export function toIstDateAndTime(isoStr?: string | null): { date: string; time: string } {
  const fallbackDate = new Date();
  const d = isoStr ? new Date(isoStr) : fallbackDate;
  const target = Number.isNaN(d.getTime()) ? fallbackDate : d;

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(target);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value || '00';

  const hour = get('hour') === '24' ? '00' : get('hour');
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${hour}:${get('minute')}`,
  };
}

/**
 * Returns the end of the IST calendar day (23:59:59.999+05:30) for a given timestamp.
 */
export function getIstEndOfDayMs(timestampMs: number): number {
  const { date } = toIstDateAndTime(new Date(timestampMs).toISOString());
  return new Date(`${date}T23:59:59.999+05:30`).getTime();
}

/**
 * Classifies an event dynamically based on IST server/client time:
 * - CANCELLED / DRAFT preserve their explicit non-active states
 * - Before startAt -> UPCOMING
 * - Between startAt and endAt + 1 hour -> ONGOING (stays in Upcoming Events until 1h after end)
 * - >= 1 hour after endAt -> PAST (automatically moves to Past Events)
 * - Missing endAt -> safe fallback to end of IST day so ongoing/same-day events are not prematurely marked past
 */
export function classifyEvent(
  event: Pick<EventListItem, 'status' | 'startAt' | 'endAt' | 'allDay'>,
  now: Date | number = Date.now()
): EventLifecycleStatus {
  const rawStatus = (event.status || 'UPCOMING').toUpperCase();
  if (rawStatus === 'CANCELLED') return 'CANCELLED';
  if (rawStatus === 'DRAFT') return 'DRAFT';

  const nowMs = typeof now === 'number' ? now : now.getTime();
  const startMs = event.startAt ? Date.parse(event.startAt) : Number.NaN;

  if (Number.isNaN(startMs)) {
    return rawStatus === 'COMPLETED' ? 'PAST' : 'UPCOMING';
  }

  let effectiveEndMs: number;
  const parsedEndMs = event.endAt ? Date.parse(event.endAt) : Number.NaN;

  if (!Number.isNaN(parsedEndMs)) {
    // Guard against events across midnight stored with end time < start time on the same date
    effectiveEndMs = parsedEndMs < startMs ? parsedEndMs + 24 * ONE_HOUR_MS : parsedEndMs;
  } else {
    // Missing end time: safe fallback to end of the event's IST day
    effectiveEndMs = getIstEndOfDayMs(startMs);
  }

  const pastThresholdMs = effectiveEndMs + ONE_HOUR_MS;

  if (nowMs >= pastThresholdMs) {
    return 'PAST';
  }
  if (nowMs >= startMs) {
    return 'ONGOING';
  }
  // If admin explicitly marked COMPLETED for a future/unstarted record with no end time, respect it only if no valid future window
  if (rawStatus === 'COMPLETED' && !event.endAt && nowMs > getIstEndOfDayMs(startMs)) {
    return 'PAST';
  }
  return 'UPCOMING';
}

export function isUpcomingOrOngoing(status: EventLifecycleStatus): boolean {
  return status === 'UPCOMING' || status === 'ONGOING';
}

export function isPastEvent(status: EventLifecycleStatus): boolean {
  return status === 'PAST';
}

export function formatEventDateIst(isoString?: string | null): string {
  if (!isoString) return 'Date TBD';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatEventTimeIst(isoString?: string | null): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
