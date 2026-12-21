import { apiClient } from '@/api/client';

export type CommentModuleType =
  | 'EVENT'
  | 'NEWS_BLOG'
  | 'KNOW_YOUR_RIGHTS'
  | 'WHAT_HRSJM_DOES';

export type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminCommentItem {
  id: string;
  module_type: CommentModuleType;
  post_id: string;
  post_title: string | null;
  visitor_name: string;
  visitor_email: string;
  content: string;
  status: CommentStatus;
  created_at: string;
  reviewed_at: string | null;
}

export interface PostCommentSettingItem {
  id?: string;
  module_type: CommentModuleType;
  post_id: string;
  post_title: string | null;
  comments_enabled: boolean;
  updated_at?: string;
}

export const commentsService = {
  async listAdminComments(params?: {
    status?: CommentStatus | 'ALL';
    module_type?: CommentModuleType | 'ALL';
    search?: string;
  }): Promise<AdminCommentItem[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
      query.set('status', params.status);
    }
    if (params?.module_type && params.module_type !== 'ALL') {
      query.set('module', params.module_type);
    }
    if (params?.search?.trim()) {
      query.set('search', params.search.trim());
    }
    const qs = query.toString();
    const res = await apiClient.get<any>(`/admin/comments${qs ? `?${qs}` : ''}`);
    const payload = res?.data ?? res;
    return Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
  },

  async updateCommentStatus(id: string, status: 'APPROVED' | 'REJECTED'): Promise<AdminCommentItem> {
    const res = await apiClient.patch<any>(`/admin/comments/${id}/status`, { status });
    return res?.data ?? res;
  },

  async deleteComment(id: string): Promise<void> {
    await apiClient.delete(`/admin/comments/${id}`);
  },

  async getPostSetting(moduleType: CommentModuleType, postId: string): Promise<PostCommentSettingItem> {
    const res = await apiClient.get<any>(
      `/admin/comments/settings?module=${encodeURIComponent(moduleType)}&post_id=${encodeURIComponent(postId)}`
    );
    const data = res?.data ?? res;
    return {
      module_type: moduleType,
      post_id: postId,
      post_title: data?.post_title ?? null,
      comments_enabled: Boolean(data?.comments_enabled),
    };
  },

  async listPostSettings(moduleType?: CommentModuleType): Promise<PostCommentSettingItem[]> {
    const qs = moduleType ? `?module=${encodeURIComponent(moduleType)}` : '';
    const res = await apiClient.get<any>(`/admin/comments/settings${qs}`);
    const data = res?.data ?? res;
    return Array.isArray(data?.items) ? data.items : [];
  },

  async savePostSetting(payload: {
    module_type: CommentModuleType;
    post_id: string;
    post_title?: string;
    comments_enabled: boolean;
  }): Promise<PostCommentSettingItem> {
    const res = await apiClient.put<any>('/admin/comments/settings', payload);
    return res?.data ?? res;
  },
};
