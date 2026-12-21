import { apiClient, ENDPOINTS } from '@/api';
import type {
  WhistleblowerLetterFormState,
  WhistleblowerLetterItem,
  WhistleblowerLetterStatus,
} from '../types/whistleblowerLetter.types';

export interface WhistleblowerLettersListResponse {
  items: WhistleblowerLetterItem[];
  stats: { total: number; published: number; drafts: number };
  totalCount: number;
}

function toPayload(form: Partial<WhistleblowerLetterFormState>) {
  return {
    title: form.title?.trim(),
    reference_number: form.reference_number?.trim() || null,
    short_description: form.short_description?.trim(),
    content: form.content?.trim() || null,
    pdf_url: form.pdf_url || null,
    pdf_filename: form.pdf_filename || null,
    status: form.status,
    published_at: form.published_at ? new Date(form.published_at).toISOString() : null,
  };
}

export const whistleblowerLettersService = {
  async list(params?: {
    status?: WhistleblowerLetterStatus | 'ALL';
    search?: string;
  }): Promise<WhistleblowerLettersListResponse> {
    return apiClient.get<WhistleblowerLettersListResponse>(
      ENDPOINTS.whistleblowerLetters.list,
      {
        params: {
          status: params?.status && params.status !== 'ALL' ? params.status : undefined,
          search: params?.search?.trim() || undefined,
        },
      },
    );
  },

  async getById(id: string): Promise<WhistleblowerLetterItem> {
    return apiClient.get<WhistleblowerLetterItem>(
      ENDPOINTS.whistleblowerLetters.getById(id),
    );
  },

  async create(form: WhistleblowerLetterFormState): Promise<WhistleblowerLetterItem> {
    return apiClient.post<WhistleblowerLetterItem>(
      ENDPOINTS.whistleblowerLetters.create,
      toPayload(form),
    );
  },

  async update(
    id: string,
    form: Partial<WhistleblowerLetterFormState>,
  ): Promise<WhistleblowerLetterItem> {
    return apiClient.patch<WhistleblowerLetterItem>(
      ENDPOINTS.whistleblowerLetters.update(id),
      toPayload(form),
    );
  },

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    return apiClient.delete<{ deleted: true; id: string }>(
      ENDPOINTS.whistleblowerLetters.delete(id),
    );
  },
};
