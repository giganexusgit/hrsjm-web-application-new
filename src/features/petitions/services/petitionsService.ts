import { apiClient } from '../../../services/apiClient';
import type {
  CreatePetitionPayload,
  ListPetitionsQuery,
  PetitionDocument,
  PetitionItem,
  PetitionsListResponse,
  PetitionStatus,
  UpdatePetitionPayload,
  UploadPetitionDocMeta,
} from '../types/petitions.types';

const buildQueryString = (query?: ListPetitionsQuery): string => {
  if (!query) return '';
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.category && query.category !== 'ALL') params.set('category', query.category);
  if (query.status && query.status !== 'ALL') params.set('status', query.status);
  if (query.sort) params.set('sort', query.sort);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

const buildDocFormData = (file: File, meta: UploadPetitionDocMeta): FormData => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('document_kind', meta.document_kind);
  if (meta.title) formData.append('title', meta.title);
  if (meta.page_count !== undefined) formData.append('page_count', String(meta.page_count));
  if (meta.is_public !== undefined) formData.append('is_public', String(meta.is_public));
  if (meta.reply_authority) formData.append('reply_authority', meta.reply_authority);
  if (meta.reply_reference) formData.append('reply_reference', meta.reply_reference);
  if (meta.reply_date) formData.append('reply_date', meta.reply_date);
  if (meta.notes) formData.append('notes', meta.notes);
  return formData;
};

export const petitionsService = {
  // Admin APIs
  listAdmin: (query?: ListPetitionsQuery) =>
    apiClient.get<PetitionsListResponse>(`/petitions/admin${buildQueryString(query)}`),

  getNextReference: () =>
    apiClient.get<{ reference_number: string }>('/petitions/admin/next-reference'),

  getAdminById: (id: string) =>
    apiClient.get<PetitionItem>(`/petitions/admin/${id}`),

  create: (payload: CreatePetitionPayload) =>
    apiClient.post<PetitionItem>('/petitions', payload),

  update: (id: string, payload: UpdatePetitionPayload) =>
    apiClient.patch<PetitionItem>(`/petitions/${id}`, payload),

  updateStatus: (id: string, status: PetitionStatus) =>
    apiClient.patch<PetitionItem>(`/petitions/${id}/status`, { status }),

  remove: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/petitions/${id}`),

  uploadDocument: (petitionId: string, file: File, meta: UploadPetitionDocMeta) =>
    apiClient.upload<PetitionDocument>(
      `/petitions/${petitionId}/documents`,
      buildDocFormData(file, meta),
    ),

  replaceDocument: (
    petitionId: string,
    docId: string,
    file: File,
    meta: UploadPetitionDocMeta,
  ) =>
    apiClient.put<PetitionDocument>(
      `/petitions/${petitionId}/documents/${docId}`,
      buildDocFormData(file, meta),
    ),

  deleteDocument: (petitionId: string, docId: string) =>
    apiClient.delete<{ deleted: boolean }>(`/petitions/${petitionId}/documents/${docId}`),

  // Public APIs
  listPublic: (query?: ListPetitionsQuery) =>
    apiClient.get<PetitionsListResponse>(`/petitions/public${buildQueryString(query)}`),

  getPublicByIdOrSlug: (idOrSlug: string) =>
    apiClient.get<PetitionItem>(`/petitions/public/${encodeURIComponent(idOrSlug)}`),

  trackView: (idOrSlug: string) =>
    apiClient.post<{ views_count: number }>(`/petitions/public/${encodeURIComponent(idOrSlug)}/view`),

  trackShare: (idOrSlug: string) =>
    apiClient.post<{ shares_count: number }>(`/petitions/public/${encodeURIComponent(idOrSlug)}/share`),

  getDocumentDownloadUrl: (docId: string) => `/api/v1/petitions/documents/${docId}/download`,

  async downloadDocumentWithAuth(docId: string, fileName: string): Promise<void> {
    const token = localStorage.getItem('hrsjm_auth_token');
    const res = await fetch(`/api/v1/petitions/documents/${docId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
