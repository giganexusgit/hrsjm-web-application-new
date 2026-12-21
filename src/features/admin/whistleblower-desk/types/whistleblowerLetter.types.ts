export type WhistleblowerLetterStatus = 'DRAFT' | 'PUBLISHED';

export interface WhistleblowerLetterItem {
  id: string;
  title: string;
  slug: string | null;
  reference_number: string | null;
  short_description: string;
  content: string | null;
  pdf_url: string | null;
  pdf_filename: string | null;
  status: WhistleblowerLetterStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WhistleblowerLetterFormState {
  title: string;
  reference_number: string;
  short_description: string;
  content: string;
  pdf_url: string | null;
  pdf_filename: string | null;
  status: WhistleblowerLetterStatus;
  published_at: string;
}
