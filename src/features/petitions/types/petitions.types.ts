export type PetitionStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type PetitionDocumentKind =
  | 'OFFICIAL_LETTER'
  | 'SUBMITTED_PETITION'
  | 'DEPARTMENT_REPLY'
  | 'SUPPORTING_DOC'
  | 'FEATURED_IMAGE'
  | 'RELATED_IMAGE';

export interface PetitionDocument {
  id: string;
  petition_id: string;
  document_kind: PetitionDocumentKind;
  title: string;
  file_name: string;
  original_file_name: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  page_count: number;
  is_public: boolean;
  reply_authority?: string | null;
  reply_reference?: string | null;
  reply_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PetitionItem {
  id: string;
  title: string;
  slug?: string | null;
  reference_number: string;
  category: string;
  incident_date?: string | null;
  description: string;
  content?: string | null;
  featured_image_url?: string | null;
  petition_pdf_url?: string | null;
  status: PetitionStatus;
  published_at?: string | null;
  views_count: number;
  shares_count: number;
  pages_count: number;
  letters_count: number;
  replies_count: number;
  total_pages: number;
  documents?: PetitionDocument[];
  created_at: string;
  updated_at: string;
}

export interface PetitionsStats {
  totalPetitions: number;
  activePetitions: number;
  draftPetitions: number;
  lettersUploaded: number;
  departmentReplies: number;
}

export interface PetitionsListResponse {
  items: PetitionItem[];
  stats: PetitionsStats;
  categories: string[];
  totalCount: number;
  page: number;
  limit: number;
}

export interface CreatePetitionPayload {
  title: string;
  reference_number?: string;
  category: string;
  incident_date?: string;
  description: string;
  content?: string;
  featured_image_url?: string;
  petition_pdf_url?: string;
  status?: PetitionStatus;
  pages_count?: number;
}

export type UpdatePetitionPayload = Partial<CreatePetitionPayload>;

export interface ListPetitionsQuery {
  search?: string;
  category?: string;
  status?: string;
  sort?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
}

export interface UploadPetitionDocMeta {
  document_kind: PetitionDocumentKind;
  title?: string;
  page_count?: number;
  is_public?: boolean;
  reply_authority?: string;
  reply_reference?: string;
  reply_date?: string;
  notes?: string;
}

export const PETITION_CATEGORIES = [
  'Mob Violence',
  'Tribal Rights',
  "Women's Rights",
  'Civil Rights',
  'Caste Discrimination',
  'Environmental Justice',
  'Custodial & Police Accountability',
  'Labour & Welfare',
] as const;
