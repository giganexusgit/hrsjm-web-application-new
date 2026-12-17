import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import {
  Calendar,
  MapPin,
  Search,
  X,
  Clock,
  CheckCircle,
  HeartHandshake,
} from 'lucide-react';
import { eventsStore } from '../../admin/events/store/eventsStore';
import { isAdminCreatedEvent } from '../../admin/events/services/eventsService';
import type { EventListItem } from '../../admin/events/types/events.types';
import { filterEventsForRole } from '@/features/content';
import { EventDonationModal } from '../../admin/events/components/EventDonationModal';
import { EventDetailsView } from '../../admin/events/components/EventDetailsView';
import { useUserAuth } from '../store/userAuthStore';
import {
  classifyEvent,
  isPastEvent,
  isUpcomingOrOngoing,
  IST_TIMEZONE,
} from '../../admin/events/utils/eventClassification';

const EVENT_CATEGORIES = [
  'All',
  'Workshop',
  'Awareness',
  'Community',
  'Seminar',
  'Awareness Camp',
  'Relief Activity',
];

const matchesEventFilter = (selected: string, event: EventListItem): boolean => {
  if (!selected || selected === 'All') return true;

  const sel = selected.toLowerCase().trim();
  const cat = (event.category || '').toLowerCase();
  const title = (event.title || '').toLowerCase();
  const desc = (event.description || '').toLowerCase();
  const tags = (event.tags || []).map((t: string) => t.toLowerCase());

  if (sel === 'workshop') {
    return cat.includes('workshop') || title.includes('workshop') || tags.some((t: string) => t.includes('workshop'));
  }

  if (sel === 'awareness') {
    return cat.includes('awareness') || title.includes('awareness') || tags.some((t: string) => t.includes('awareness'));
  }

  if (sel === 'comunity' || sel === 'community') {
    return (
      cat.includes('community') ||
      cat.includes('comunity') ||
      title.includes('community') ||
      desc.includes('community') ||
      tags.some((t: string) => t.includes('community'))
    );
  }

  if (sel === 'seminar') {
    return cat.includes('seminar') || title.includes('seminar') || tags.some((t: string) => t.includes('seminar'));
  }

  if (sel === 'awareness camp' || sel === 'camp') {
    return cat.includes('camp') || title.includes('camp') || tags.some((t: string) => t.includes('camp'));
  }

  if (sel === 'relief activity' || sel === 'relief') {
    return (
      cat.includes('relief') ||
      cat.includes('activity') ||
      title.includes('relief') ||
      tags.some((t: string) => t.includes('relief'))
    );
  }

  return cat.includes(sel) || title.includes(sel) || tags.some((t: string) => t.includes(sel));
};

export const UserEventsPage: React.FC = () => {
  const { user } = useUserAuth();
  const snapshot = useSyncExternalStore(eventsStore.subscribe, eventsStore.getSnapshot);
  const events = useMemo(() => {
    return filterEventsForRole(snapshot.events.filter(isAdminCreatedEvent), 'USER');
  }, [snapshot.events]);

  const [loading, setLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState<EventListItem | null>(null);
  const [contributeEvent, setContributeEvent] = useState<EventListItem | null>(null);
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('hrsjm_registered_events');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadEvents = React.useCallback(() => {
    setLoading(true);
    setEventsError(null);
    eventsStore
      .fetchEvents()
      .catch((err: unknown) => {
        setEventsError(err instanceof Error ? err.message : 'Unable to load events.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const { upcomingEvents, pastEvents } = useMemo(() => {
    const upcoming: EventListItem[] = [];
    const past: EventListItem[] = [];
    for (const e of events) {
      const lifecycle = classifyEvent(e);
      if (isUpcomingOrOngoing(lifecycle)) upcoming.push(e);
      else if (isPastEvent(lifecycle)) past.push(e);
    }
    return { upcomingEvents: upcoming, pastEvents: past };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const source = activeTab === 'UPCOMING' ? upcomingEvents : pastEvents;
    return source.filter(e => {
      const matchesCat = matchesEventFilter(selectedCategory, e);
      const matchesSearch =
        !search.trim() ||
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        (e.location && e.location.toLowerCase().includes(search.toLowerCase())) ||
        (e.description && e.description.toLowerCase().includes(search.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  }, [activeTab, upcomingEvents, pastEvents, selectedCategory, search]);

  const handleRegister = (eventId: string) => {
    setRegisteredEvents(prev => {
      const next = new Set([...prev, eventId]);
      try {
        localStorage.setItem('hrsjm_registered_events', JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage error
      }
      return next;
    });
    setSuccessMessage('Interest saved! Event details are bookmarked in your portal.');
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const parseEventDate = (isoString?: string) => {
    try {
      if (!isoString) return { day: '--', month: 'TBD', year: '', time: 'Time TBD' };
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { day: '--', month: 'TBD', year: '', time: 'Time TBD' };
      return {
        day: String(d.toLocaleDateString('en-IN', { timeZone: IST_TIMEZONE, day: '2-digit' })),
        month: d.toLocaleDateString('en-US', { timeZone: IST_TIMEZONE, month: 'short' }).toUpperCase(),
        year: String(d.toLocaleDateString('en-IN', { timeZone: IST_TIMEZONE, year: 'numeric' })),
        time: d.toLocaleTimeString('en-IN', { timeZone: IST_TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: true }),
      };
    } catch {
      return { day: '--', month: 'TBD', year: '', time: 'Time TBD' };
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#06294D] text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E9B82E]/20 text-[#FAD465] text-xs font-bold uppercase tracking-wider mb-2">
            <Calendar size={14} />
            <span>Community Conventions & Action</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-serif text-white">Events</h1>
          <p className="text-xs sm:text-sm text-slate-200 mt-1">
            Participate in nationwide constitutional workshops, legal assistance camps, youth conventions, and human rights rallies.
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full md:w-72 relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search events or locations..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-9 py-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FAD465]"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {eventsError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span>{eventsError}</span>
          <button
            type="button"
            onClick={loadEvents}
            className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle size={18} className="text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Upcoming Events / Past Events Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('UPCOMING')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'UPCOMING'
              ? 'bg-[#06294D] text-[#FAD465] shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <span>Upcoming Events</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
              activeTab === 'UPCOMING' ? 'bg-[#FAD465]/20 text-[#FAD465]' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {upcomingEvents.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('PAST')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'PAST'
              ? 'bg-[#06294D] text-[#FAD465] shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <span>Past Events</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
              activeTab === 'PAST' ? 'bg-[#FAD465]/20 text-[#FAD465]' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {pastEvents.length}
          </span>
        </button>
      </div>

      {/* Categories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {EVENT_CATEGORIES.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#06294D] text-[#FAD465] shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <Calendar size={36} className="mx-auto mb-2 text-slate-400" />
          <p className="text-sm font-bold text-slate-700">No events found</p>
          <p className="text-xs text-slate-400 mt-1">Try selecting another category or clear your search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map(event => {
            const { day, month, time } = parseEventDate(event.startAt);
            const isRegistered = registeredEvents.has(event.id);
            const lifecycle = classifyEvent(event);
            const statusBadge =
              lifecycle === 'ONGOING'
                ? { label: 'Ongoing', cls: 'bg-sky-600 text-white' }
                : lifecycle === 'PAST'
                ? { label: 'Event Held', cls: 'bg-emerald-700 text-white' }
                : { label: 'Upcoming', cls: 'bg-amber-500 text-[#011F39]' };

            return (
              <div
                key={event.id}
                className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Event Image */}
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  <img
                    src={event.coverImageUrl || '/assets/images/event-legal-awareness.jpg'}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                  {/* Calendar Badge */}
                  <div className="absolute top-3 left-3 bg-white/95 rounded-xl px-2.5 py-1 text-center shadow-md">
                    <span className="block text-base font-black text-[#06294D] leading-none">{day}</span>
                    <span className="block text-[9.5px] font-bold text-amber-600 uppercase tracking-wider">
                      {month}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                    {isRegistered && (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-md">
                        Enrolled ✓
                      </span>
                    )}
                  </div>

                  <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#06294D]/90 text-white uppercase tracking-wider backdrop-blur-xs">
                    {event.category || 'Human Rights'}
                  </span>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold font-serif text-[#06294D] group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug mb-2">
                      {event.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                      {event.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{event.location || 'Location TBD'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-slate-400 shrink-0" />
                      <span>{time}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="p-4 pt-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(event)}
                    className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-bold text-[#06294D] hover:bg-slate-50 transition-colors cursor-pointer text-center"
                  >
                    View Details
                  </button>
                  {event.isDonationEnabled && (
                    <button
                      type="button"
                      onClick={() => setContributeEvent(event)}
                      className="py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer bg-[#FAD465] hover:bg-[#E9B82E] text-[#011F39] shadow-xs flex items-center gap-1.5"
                    >
                      <HeartHandshake size={14} className="text-[#011F39]" />
                      <span>Donate Now</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Details View Modal (matches images 1, 2, 3) */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 animate-in fade-in"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="relative w-full max-w-xl min-h-screen sm:min-h-0 sm:max-h-[92vh] sm:rounded-3xl overflow-y-auto shadow-2xl bg-[#FAF7F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <EventDetailsView
              event={selectedEvent}
              onBack={() => setSelectedEvent(null)}
              onRegister={(ev) => handleRegister(ev.id)}
              isRegistered={registeredEvents.has(selectedEvent.id)}
              onDonateClick={(ev) => {
                setSelectedEvent(null);
                setContributeEvent(ev);
              }}
            />
          </div>
        </div>
      )}

      {/* Event Voluntary Donation Modal */}
      <EventDonationModal
        event={contributeEvent}
        isOpen={Boolean(contributeEvent)}
        onClose={() => setContributeEvent(null)}
        defaultDonorName={user?.full_name || ''}
        defaultDonorMobile={user?.mobile_number || ''}
        defaultDonorEmail={user?.email || ''}
      />
    </div>
  );
};

