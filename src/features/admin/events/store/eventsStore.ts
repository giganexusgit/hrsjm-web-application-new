import {
  type EventListItem,
  type EventStatsSummary,
  type EventUiStatus,
  type CreateEventFormState,
  isEventFeatured,
} from '../types/events.types';
import { eventsService } from '../services/eventsService';
import { commentsService } from '../../comments/services/commentsService';
import {
  buildIstIsoString,
  classifyEvent,
  isPastEvent,
  isUpcomingOrOngoing,
} from '../utils/eventClassification';

const STORAGE_KEY = 'hrsjm_local_events_v1';
const SECONDARY_IMAGES_KEY = 'hrsjm_event_secondary_images_v1';
const CACHE_TTL_MS = 60_000;

function readSecondaryImages(): Record<string, string> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage?.getItem(SECONDARY_IMAGES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSecondaryImage(eventId: string, url: string | null | undefined): void {
  try {
    if (typeof window === 'undefined') return;
    const map = readSecondaryImages();
    if (url) {
      map[eventId] = url;
    } else {
      delete map[eventId];
    }
    window.localStorage?.setItem(SECONDARY_IMAGES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function withSecondaryImage(event: EventListItem): EventListItem {
  if (event.secondaryImageUrl) return event;
  const saved = readSecondaryImages()[event.id];
  return saved ? { ...event, secondaryImageUrl: saved } : event;
}

class EventsStore {
  private events: EventListItem[] = [];
  private listeners: Set<() => void> = new Set();
  private version = 0;
  private cachedSnapshot: { events: EventListItem[]; version: number };
  private inFlightFetch: Promise<void> | null = null;
  private lastFetchedAt = 0;

  constructor() {
    this.events = this.loadPersisted();
    this.sortInternal();
    this.cachedSnapshot = {
      events: this.events,
      version: this.version,
    };

    if (typeof window !== 'undefined') {
      window.setInterval(() => {
        this.refreshComputedStatuses();
      }, 30_000);
    }
  }

  private refreshComputedStatuses(): void {
    let changed = false;
    const now = Date.now();
    this.events = this.events.map((e) => {
      const nextComputed = classifyEvent(e, now);
      if (e.computedStatus !== nextComputed) {
        changed = true;
        return { ...e, computedStatus: nextComputed };
      }
      return e;
    });
    if (changed) {
      this.notify();
    }
  }

  private sortInternal(): void {
    this.events.sort((a, b) => {
      const timeA = new Date(a.startAt || 0).getTime() || 0;
      const timeB = new Date(b.startAt || 0).getTime() || 0;
      return timeB - timeA;
    });
  }

  private loadPersisted(): EventListItem[] {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage?.removeItem(STORAGE_KEY);
        const raw = window.sessionStorage?.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.events));
      }
    } catch {
      // Ignore quota errors
    }
  }

  private notify(): void {
    this.version += 1;
    this.cachedSnapshot = {
      events: [...this.events],
      version: this.version,
    };
    this.persist();
    this.listeners.forEach((l) => l());
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): { events: EventListItem[]; version: number } => {
    return this.cachedSnapshot;
  };

  public getAllEvents(): EventListItem[] {
    return [...this.events];
  }

  public getUpcomingEvents(now: Date | number = Date.now()): EventListItem[] {
    return this.events.filter((e) => isUpcomingOrOngoing(classifyEvent(e, now)));
  }

  public getPastEvents(now: Date | number = Date.now()): EventListItem[] {
    return this.events.filter((e) => isPastEvent(classifyEvent(e, now)));
  }

  public getEventById(id: string): EventListItem | undefined {
    return this.events.find((e) => e.id === id);
  }

  public getStats(): EventStatsSummary {
    let upcoming = 0;
    let completed = 0;
    let cancelled = 0;
    let drafts = 0;
    const now = Date.now();

    for (const e of this.events) {
      const lifecycle = classifyEvent(e, now);
      if (isUpcomingOrOngoing(lifecycle)) upcoming++;
      else if (lifecycle === 'PAST') completed++;
      else if (lifecycle === 'CANCELLED') cancelled++;
      else if (lifecycle === 'DRAFT') drafts++;
    }

    return {
      total: this.events.length,
      upcoming,
      completed,
      cancelled,
      drafts,
    };
  }

  public async fetchEvents(force = false): Promise<void> {
    if (!force && this.events.length > 0 && Date.now() - this.lastFetchedAt < CACHE_TTL_MS) {
      return;
    }
    if (this.inFlightFetch) {
      return this.inFlightFetch;
    }

    this.inFlightFetch = (async () => {
      try {
        const items = await eventsService.list();
        if (Array.isArray(items)) {
          this.events = items.map(withSecondaryImage);
          this.sortInternal();
          this.lastFetchedAt = Date.now();
          this.notify();
        }
      } catch {
        // Offline fallback: keep local data
      } finally {
        this.inFlightFetch = null;
      }
    })();

    return this.inFlightFetch;
  }

  public async fetchEventById(id: string): Promise<EventListItem | undefined> {
    const item = withSecondaryImage(await eventsService.getById(id));
    const index = this.events.findIndex((e) => e.id === id);
    if (index !== -1) {
      this.events[index] = item;
    } else {
      this.events.unshift(item);
      this.sortInternal();
    }
    this.notify();
    return item;
  }

  public async createEvent(form: CreateEventFormState): Promise<EventListItem> {
    // If newly created event is featured, unfeature any other existing featured events
    if (form.isFeatured || isEventFeatured(form.tags)) {
      const otherFeatured = this.events.filter((e) => isEventFeatured(e.tags));
      for (const other of otherFeatured) {
        const strippedTags = (other.tags || []).filter(
          (t) => t.trim().toLowerCase() !== 'featured' && t.trim().toLowerCase() !== 'featured event'
        );
        eventsService.update(other.id, { tags: strippedTags }).catch(() => {});
        const oIdx = this.events.findIndex((e) => e.id === other.id);
        if (oIdx !== -1) {
          this.events[oIdx] = {
            ...this.events[oIdx],
            tags: strippedTags,
            isFeatured: false,
          };
        }
      }
    }

    let newEvent: EventListItem;
    try {
      newEvent = await eventsService.create(form);
    } catch {
      // Offline mock fallback
      const startAt = form.eventDate && form.startTime
        ? buildIstIsoString(form.eventDate, form.startTime)
        : new Date().toISOString();

      const endDateStr = form.endDate || form.eventDate;
      let endAt = endDateStr && form.endTime
        ? buildIstIsoString(endDateStr, form.endTime)
        : undefined;
      if (endAt && Date.parse(endAt) < Date.parse(startAt)) {
        endAt = new Date(Date.parse(endAt) + 24 * 60 * 60 * 1000).toISOString();
      }
      const computed = classifyEvent({
        status: form.status === 'DRAFT' ? 'DRAFT' : 'UPCOMING',
        startAt,
        endAt: endAt || null,
        allDay: form.allDay || false,
      });

      newEvent = {
        id: `e-${Date.now().toString(36)}`,
        title: form.title.trim(),
        description: form.description.trim(),
        shortInformation: form.shortInformation.trim() || null,
        category: form.category || 'Seminar',
        eventType: form.eventType || 'IN_PERSON',
        coverImageUrl: form.coverImageUri || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
        secondaryImageUrl: form.secondaryImageUri || null,
        startAt,
        endAt,
        allDay: form.allDay || false,
        location: form.location.trim(),
        address: form.address.trim() || undefined,
        organizer: form.organizedBy.trim() || 'HRSJM Mission',
        registrations: 0,
        capacity: form.totalSeats ? parseInt(form.totalSeats, 10) : 100,
        perPersonLimit: form.perPersonLimit ? parseInt(form.perPersonLimit, 10) : 1,
        targetAudience: form.targetAudience || 'Open to All',
        language: form.language || 'English, Hindi',
        tags: form.tags,
        status: form.status === 'DRAFT' ? 'DRAFT' : computed === 'PAST' ? 'COMPLETED' : 'UPCOMING',
        computedStatus: computed,
        isDonationEnabled: Boolean(form.isDonationEnabled),
        donationMessage: form.isDonationEnabled && form.donationMessage ? form.donationMessage.trim() : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    if (form.secondaryImageUri) {
      writeSecondaryImage(newEvent.id, form.secondaryImageUri);
      newEvent = { ...newEvent, secondaryImageUrl: form.secondaryImageUri };
    }

    this.events.unshift(newEvent);
    this.sortInternal();
    this.notify();
    commentsService
      .savePostSetting({
        module_type: 'EVENT',
        post_id: newEvent.id,
        post_title: form.title.trim(),
        comments_enabled: Boolean(form.commentsEnabled),
      })
      .catch(() => undefined);
    return newEvent;
  }

  public async updateEvent(
    id: string,
    updates: Partial<EventListItem>
  ): Promise<EventListItem | undefined> {
    // If updating tags and the new tags contain 'Featured', automatically unfeature other events
    if (updates.tags && isEventFeatured(updates.tags)) {
      const otherFeatured = this.events.filter(
        (e) => e.id !== id && isEventFeatured(e.tags)
      );
      for (const other of otherFeatured) {
        const strippedTags = (other.tags || []).filter(
          (t) => t.trim().toLowerCase() !== 'featured' && t.trim().toLowerCase() !== 'featured event'
        );
        eventsService.update(other.id, { tags: strippedTags }).catch(() => {});
        const oIdx = this.events.findIndex((e) => e.id === other.id);
        if (oIdx !== -1) {
          this.events[oIdx] = {
            ...this.events[oIdx],
            tags: strippedTags,
            isFeatured: false,
          };
        }
      }
    }

    let savedEvent: EventListItem | undefined;
    if (!id.startsWith('e-')) {
      savedEvent = await eventsService.update(id, updates);
    }

    if (updates.secondaryImageUrl !== undefined) {
      writeSecondaryImage(id, updates.secondaryImageUrl);
    }

    if (updates.commentsEnabled !== undefined) {
      commentsService
        .savePostSetting({
          module_type: 'EVENT',
          post_id: id,
          post_title: updates.title?.trim() || this.events.find((e) => e.id === id)?.title,
          comments_enabled: Boolean(updates.commentsEnabled),
        })
        .catch(() => undefined);
    }

    const index = this.events.findIndex((e) => e.id === id);
    if (index !== -1) {
      const baseUpdated: EventListItem = savedEvent ?? {
        ...this.events[index],
        ...updates,
        isFeatured: updates.tags !== undefined ? isEventFeatured(updates.tags) : this.events[index].isFeatured,
        updated_at: new Date().toISOString(),
      };
      const updated: EventListItem =
        updates.secondaryImageUrl !== undefined
          ? { ...baseUpdated, secondaryImageUrl: updates.secondaryImageUrl }
          : withSecondaryImage(baseUpdated);
      this.events[index] = updated;
      this.sortInternal();
      this.notify();
      return updated;
    }

    if (savedEvent) {
      this.events.unshift(savedEvent);
      this.sortInternal();
      this.notify();
      return savedEvent;
    }
    return undefined;
  }

  /**
   * Set an event as the sole Featured Event (or unfeature it).
   * Ensures strictly only ONE event is featured across the entire system.
   */
  public async setFeaturedEvent(targetId: string, shouldBeFeatured: boolean): Promise<boolean> {
    const target = this.events.find((e) => e.id === targetId);
    if (!target) return false;

    try {
      if (shouldBeFeatured) {
        // 1. Unfeature any OTHER event that is currently featured
        const otherFeaturedEvents = this.events.filter(
          (e) => e.id !== targetId && isEventFeatured(e.tags)
        );

        for (const other of otherFeaturedEvents) {
          const strippedTags = (other.tags || []).filter(
            (t) => t.trim().toLowerCase() !== 'featured' && t.trim().toLowerCase() !== 'featured event'
          );
          try {
            await eventsService.update(other.id, { tags: strippedTags });
          } catch (e) {
            console.warn(`Failed to unfeature event ${other.id}:`, e);
          }
          const idx = this.events.findIndex((e) => e.id === other.id);
          if (idx !== -1) {
            this.events[idx] = {
              ...this.events[idx],
              tags: strippedTags,
              isFeatured: false,
              updated_at: new Date().toISOString(),
            };
          }
        }

        // 2. Feature the target event
        const cleanTags = (target.tags || []).filter(
          (t) => t.trim().toLowerCase() !== 'featured' && t.trim().toLowerCase() !== 'featured event'
        );
        cleanTags.unshift('Featured');

        try {
          await eventsService.update(targetId, { tags: cleanTags });
        } catch (e) {
          console.warn(`Failed to feature event ${targetId}:`, e);
        }

        const targetIdx = this.events.findIndex((e) => e.id === targetId);
        if (targetIdx !== -1) {
          this.events[targetIdx] = {
            ...this.events[targetIdx],
            tags: cleanTags,
            isFeatured: true,
            updated_at: new Date().toISOString(),
          };
        }
      } else {
        // Unfeature this target event
        const strippedTags = (target.tags || []).filter(
          (t) => t.trim().toLowerCase() !== 'featured' && t.trim().toLowerCase() !== 'featured event'
        );
        try {
          await eventsService.update(targetId, { tags: strippedTags });
        } catch (e) {
          console.warn(`Failed to unfeature event ${targetId}:`, e);
        }

        const targetIdx = this.events.findIndex((e) => e.id === targetId);
        if (targetIdx !== -1) {
          this.events[targetIdx] = {
            ...this.events[targetIdx],
            tags: strippedTags,
            isFeatured: false,
            updated_at: new Date().toISOString(),
          };
        }
      }

      this.sortInternal();
      this.notify();
      return true;
    } catch (err) {
      console.error('Failed to set featured event:', err);
      this.notify();
      return false;
    }
  }

  public async updateStatus(id: string, status: EventUiStatus): Promise<boolean> {
    const updated = await this.updateEvent(id, { status });
    return Boolean(updated);
  }

  public async deleteEvent(id: string): Promise<boolean> {
    try {
      await eventsService.delete(id);
    } catch {
      // Offline fallback
    }

    this.events = this.events.filter((e) => e.id !== id);
    this.notify();
    return true;
  }
}

export const eventsStore = new EventsStore();

