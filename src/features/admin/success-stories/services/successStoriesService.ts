import { apiClient, ENDPOINTS } from '@/api';
import type {
  SuccessStoryFormState,
  SuccessStoryItem,
  SuccessStoryStatsSummary,
  SuccessStoryStatus,
} from '../types/successStory.types';

export interface SuccessStoriesListResponse {
  items: SuccessStoryItem[];
  stats: SuccessStoryStatsSummary;
  totalCount: number;
  page: number;
  limit: number;
}

const LOCAL_STORAGE_KEY = 'hrsjm_local_success_stories_v1';

const SEED_STORIES: SuccessStoryItem[] = [
  {
    id: 'seed-story-1',
    beneficiary_name: 'Sunita Devi',
    is_anonymous: false,
    photograph_url: '/images/story-1.png',
    story_title: 'From Silence to Strength',
    location: 'Mumbai, Maharashtra',
    short_testimonial: 'HRSJM gave me a voice and a new future.',
    full_story_content: null,
    problem_faced: null,
    hrsjm_support: null,
    positive_changes: null,
    consent_confirmed: true,
    status: 'PUBLISHED',
    is_featured: true,
    display_order: 1,
    published_at: '2026-12-16T00:00:00.000Z',
    created_at: '2026-12-16T00:00:00.000Z',
    updated_at: '2026-12-16T00:00:00.000Z',
  },
  {
    id: 'seed-story-2',
    beneficiary_name: 'Ramesh Kumar',
    is_anonymous: false,
    photograph_url: '/images/story-2.png',
    story_title: 'Justice for Our Community',
    location: 'Satyenagar, Delhi',
    short_testimonial: 'With legal support, our community found hope.',
    full_story_content: null,
    problem_faced: null,
    hrsjm_support: null,
    positive_changes: null,
    consent_confirmed: true,
    status: 'PUBLISHED',
    is_featured: false,
    display_order: 2,
    published_at: '2026-12-16T00:00:00.000Z',
    created_at: '2026-12-16T00:00:00.000Z',
    updated_at: '2026-12-16T00:00:00.000Z',
  },
];

function isEndpointUnavailableError(err: unknown): boolean {
  const anyErr = err as { status?: number; message?: string; response?: { status?: number } };
  const status = anyErr?.status || anyErr?.response?.status;
  const msg = String(anyErr?.message || '');
  return (
    status === 404 ||
    msg.includes('Cannot GET') ||
    msg.includes('Cannot POST') ||
    msg.includes('Cannot PATCH') ||
    msg.includes('Cannot DELETE') ||
    msg.includes('Network Error')
  );
}

function readLocalStories(): SuccessStoryItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SEED_STORIES));
      return [...SEED_STORIES];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_STORIES];
  } catch {
    return [...SEED_STORIES];
  }
}

function writeLocalStories(items: SuccessStoryItem[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function computeStats(items: SuccessStoryItem[]): SuccessStoryStatsSummary {
  return {
    total: items.length,
    published: items.filter((i) => i.status === 'PUBLISHED').length,
    drafts: items.filter((i) => i.status === 'DRAFT').length,
    pending: items.filter((i) => i.status === 'PENDING').length,
  };
}

function toPayload(form: Partial<SuccessStoryFormState>) {
  return {
    beneficiary_name: form.is_anonymous ? null : form.beneficiary_name?.trim() || null,
    is_anonymous: Boolean(form.is_anonymous),
    photograph_url: form.photograph_url || null,
    story_title: form.story_title?.trim(),
    location: form.location?.trim() || null,
    short_testimonial: form.short_testimonial?.trim(),
    full_story_content: form.full_story_content?.trim() || null,
    problem_faced: form.problem_faced?.trim() || null,
    hrsjm_support: form.hrsjm_support?.trim() || null,
    positive_changes: form.positive_changes?.trim() || null,
    consent_confirmed: Boolean(form.consent_confirmed),
    status: form.status,
    is_featured: Boolean(form.is_featured),
    display_order: Number(form.display_order ?? 0),
    published_at: form.published_at ? new Date(form.published_at).toISOString() : null,
  };
}

export const successStoriesService = {
  async list(params?: {
    status?: SuccessStoryStatus | 'ALL';
    search?: string;
  }): Promise<SuccessStoriesListResponse> {
    try {
      return await apiClient.get<SuccessStoriesListResponse>(ENDPOINTS.successStories.list, {
        params: {
          status: params?.status && params.status !== 'ALL' ? params.status : undefined,
          search: params?.search?.trim() || undefined,
          limit: 100,
        },
      });
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const all = readLocalStories();
      const filtered = all.filter((item) => {
        if (params?.status && params.status !== 'ALL' && item.status !== params.status) {
          return false;
        }
        if (params?.search?.trim()) {
          const q = params.search.trim().toLowerCase();
          return (
            item.story_title.toLowerCase().includes(q) ||
            (item.beneficiary_name || '').toLowerCase().includes(q) ||
            item.short_testimonial.toLowerCase().includes(q)
          );
        }
        return true;
      });
      return {
        items: filtered,
        stats: computeStats(all),
        totalCount: filtered.length,
        page: 1,
        limit: 100,
      };
    }
  },

  async getById(id: string): Promise<SuccessStoryItem> {
    try {
      return await apiClient.get<SuccessStoryItem>(ENDPOINTS.successStories.getById(id));
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const found = readLocalStories().find((s) => s.id === id);
      if (!found) throw err;
      return found;
    }
  },

  async create(form: SuccessStoryFormState): Promise<SuccessStoryItem> {
    try {
      return await apiClient.post<SuccessStoryItem>(
        ENDPOINTS.successStories.create,
        toPayload(form),
      );
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const now = new Date().toISOString();
      const created: SuccessStoryItem = {
        id: `local-story-${Date.now()}`,
        beneficiary_name: form.is_anonymous ? null : form.beneficiary_name.trim() || null,
        is_anonymous: Boolean(form.is_anonymous),
        photograph_url: form.photograph_url || null,
        story_title: form.story_title.trim(),
        location: form.location.trim() || null,
        short_testimonial: form.short_testimonial.trim(),
        full_story_content: form.full_story_content.trim() || null,
        problem_faced: form.problem_faced.trim() || null,
        hrsjm_support: form.hrsjm_support.trim() || null,
        positive_changes: form.positive_changes.trim() || null,
        consent_confirmed: Boolean(form.consent_confirmed),
        status: form.status,
        is_featured: Boolean(form.is_featured),
        display_order: Number(form.display_order ?? 0),
        published_at: form.published_at ? new Date(form.published_at).toISOString() : now,
        created_at: now,
        updated_at: now,
      };
      const items = readLocalStories();
      items.unshift(created);
      writeLocalStories(items);
      return created;
    }
  },

  async update(
    id: string,
    form: Partial<SuccessStoryFormState>,
  ): Promise<SuccessStoryItem> {
    try {
      return await apiClient.patch<SuccessStoryItem>(
        ENDPOINTS.successStories.update(id),
        toPayload(form),
      );
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const items = readLocalStories();
      const idx = items.findIndex((s) => s.id === id);
      if (idx === -1) throw err;
      const updated: SuccessStoryItem = {
        ...items[idx],
        ...toPayload(form),
        story_title: form.story_title?.trim() ?? items[idx].story_title,
        short_testimonial: form.short_testimonial?.trim() ?? items[idx].short_testimonial,
        status: form.status ?? items[idx].status,
        updated_at: new Date().toISOString(),
      };
      items[idx] = updated;
      writeLocalStories(items);
      return updated;
    }
  },

  async publish(id: string): Promise<SuccessStoryItem> {
    try {
      return await apiClient.patch<SuccessStoryItem>(
        ENDPOINTS.successStories.publish(id),
        {},
      );
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const items = readLocalStories();
      const idx = items.findIndex((s) => s.id === id);
      if (idx === -1) throw err;
      if (!items[idx].consent_confirmed) {
        throw new Error(
          'Beneficiary consent confirmation is required before publishing a success story.',
        );
      }
      items[idx] = {
        ...items[idx],
        status: 'PUBLISHED',
        published_at: items[idx].published_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      writeLocalStories(items);
      return items[idx];
    }
  },

  async unpublish(id: string): Promise<SuccessStoryItem> {
    try {
      return await apiClient.patch<SuccessStoryItem>(
        ENDPOINTS.successStories.unpublish(id),
        {},
      );
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const items = readLocalStories();
      const idx = items.findIndex((s) => s.id === id);
      if (idx === -1) throw err;
      items[idx] = {
        ...items[idx],
        status: 'DRAFT',
        updated_at: new Date().toISOString(),
      };
      writeLocalStories(items);
      return items[idx];
    }
  },

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    try {
      return await apiClient.delete<{ deleted: true; id: string }>(
        ENDPOINTS.successStories.delete(id),
      );
    } catch (err) {
      if (!isEndpointUnavailableError(err)) throw err;
      const items = readLocalStories().filter((s) => s.id !== id);
      writeLocalStories(items);
      return { deleted: true, id };
    }
  },
};
