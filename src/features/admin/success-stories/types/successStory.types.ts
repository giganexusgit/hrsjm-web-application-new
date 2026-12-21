export type SuccessStoryStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED';

export interface SuccessStoryItem {
  id: string;
  beneficiary_name: string | null;
  is_anonymous: boolean;
  photograph_url: string | null;
  story_title: string;
  location: string | null;
  short_testimonial: string;
  full_story_content: string | null;
  problem_faced: string | null;
  hrsjm_support: string | null;
  positive_changes: string | null;
  consent_confirmed: boolean;
  status: SuccessStoryStatus;
  is_featured: boolean;
  display_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SuccessStoryStatsSummary {
  total: number;
  published: number;
  drafts: number;
  pending: number;
}

export interface SuccessStoryFormState {
  beneficiary_name: string;
  is_anonymous: boolean;
  photograph_url: string | null;
  story_title: string;
  location: string;
  short_testimonial: string;
  full_story_content: string;
  problem_faced: string;
  hrsjm_support: string;
  positive_changes: string;
  consent_confirmed: boolean;
  status: SuccessStoryStatus;
  is_featured: boolean;
  display_order: number;
  published_at: string;
}

export type SuccessStoryFormErrors = Partial<
  Record<keyof SuccessStoryFormState, string>
>;
