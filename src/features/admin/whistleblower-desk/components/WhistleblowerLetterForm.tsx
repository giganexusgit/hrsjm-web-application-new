import React, { useRef, useState } from 'react';
import { ArrowLeft, Save, Send, Upload, FileText, X } from 'lucide-react';
import type {
  WhistleblowerLetterFormState,
  WhistleblowerLetterStatus,
} from '../types/whistleblowerLetter.types';

interface WhistleblowerLetterFormProps {
  mode: 'create' | 'edit';
  initialState: WhistleblowerLetterFormState;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmit: (form: WhistleblowerLetterFormState) => Promise<void>;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export const WhistleblowerLetterForm: React.FC<WhistleblowerLetterFormProps> = ({
  mode,
  initialState,
  isSubmitting,
  onBack,
  onSubmit,
}) => {
  const [form, setForm] = useState<WhistleblowerLetterFormState>(initialState);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF document (.pdf).');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('PDF size must be 10 MB or less.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({
          ...prev,
          pdf_url: reader.result as string,
          pdf_filename: file.name,
        }));
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (targetStatus: WhistleblowerLetterStatus) => {
    if (!form.title.trim()) {
      setError('Letter title is required.');
      return;
    }
    if (!form.short_description.trim()) {
      setError('Short description is required.');
      return;
    }
    setError(null);
    try {
      await onSubmit({ ...form, status: targetStatus });
    } catch (err: any) {
      setError(err?.message || 'Failed to save whistleblower letter.');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        <button type="button" onClick={onBack} style={styles.backBtn}>
          <ArrowLeft size={16} />
          <span>Back to Whistleblower Desk</span>
        </button>

        <div style={styles.actions}>
          <button
            type="button"
            onClick={() => handleSave('DRAFT')}
            style={styles.secondaryBtn}
            disabled={isSubmitting}
          >
            <Save size={15} />
            <span>Save as Draft</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave('PUBLISHED')}
            style={styles.primaryBtn}
            disabled={isSubmitting}
          >
            <Send size={15} />
            <span>{isSubmitting ? 'Saving...' : 'Publish Letter'}</span>
          </button>
        </div>
      </div>

      <h1 style={styles.title}>
        {mode === 'create' ? 'Publish Whistleblower Letter' : 'Edit Whistleblower Letter'}
      </h1>
      <p style={styles.subtitle}>
        Publish official letters and communications to the public /whistleblower-desk page.
      </p>

      {error && <div style={styles.errorBanner}>{error}</div>}

      <div style={styles.card}>
        <div style={styles.twoCol}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Letter Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Official Communication on Civic Accountability"
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Reference Number</label>
            <input
              type="text"
              value={form.reference_number}
              onChange={(e) =>
                setForm((p) => ({ ...p, reference_number: e.target.value }))
              }
              placeholder="e.g. HRSJM/WB/2026/003"
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.twoCol}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Publication Date</label>
            <input
              type="date"
              value={form.published_at}
              onChange={(e) => setForm((p) => ({ ...p, published_at: e.target.value }))}
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  status: e.target.value as WhistleblowerLetterStatus,
                }))
              }
              style={styles.input}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Short Description *</label>
          <textarea
            rows={3}
            value={form.short_description}
            onChange={(e) =>
              setForm((p) => ({ ...p, short_description: e.target.value }))
            }
            placeholder="Brief summary shown on the Whistleblower Desk letter card..."
            style={styles.textarea}
          />
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Letter Body / Communication Text</label>
          <textarea
            rows={6}
            value={form.content}
            onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
            placeholder="Full text of the letter or public communication..."
            style={styles.textarea}
          />
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Attach PDF Letter (Optional)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handlePdfSelect}
            style={{ display: 'none' }}
          />
          <div style={styles.uploadRow}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={styles.uploadBtn}
            >
              <Upload size={15} />
              <span>{form.pdf_url ? 'Replace PDF' : 'Upload PDF'}</span>
            </button>
            {form.pdf_url && (
              <span style={styles.pdfChip}>
                <FileText size={14} />
                <span>{form.pdf_filename || 'letter.pdf'}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, pdf_url: null, pdf_filename: null }))
                  }
                  style={styles.clearPdfBtn}
                  title="Remove PDF"
                >
                  <X size={13} />
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: '940px', margin: '0 auto', padding: '8px 4px 40px' },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#011F39',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  actions: { display: 'flex', gap: '10px' },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 14px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#011F39',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#011F39',
    color: '#FFFFFF',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  title: { margin: 0, fontSize: '22px', fontWeight: 600, color: '#011F39' },
  subtitle: { margin: '4px 0 16px', fontSize: '13.5px', color: '#64748B' },
  errorBanner: {
    marginBottom: '14px',
    padding: '12px 14px',
    borderRadius: '8px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#B91C1C',
    fontSize: '13px',
  },
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '22px',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '14px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginBottom: '14px',
  },
  label: { fontSize: '13px', fontWeight: 500, color: '#1E293B' },
  input: {
    height: '40px',
    padding: '0 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '13.5px',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  textarea: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '13.5px',
    lineHeight: 1.55,
    color: '#0F172A',
    fontFamily: 'inherit',
  },
  uploadRow: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' },
  uploadBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '9px 14px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#011F39',
    color: '#FFFFFF',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  pdfChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 10px',
    borderRadius: '8px',
    backgroundColor: '#F0FDFA',
    border: '1px solid #99F6E4',
    color: '#0F766E',
    fontSize: '12.5px',
    fontWeight: 500,
  },
  clearPdfBtn: {
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#64748B',
    display: 'inline-flex',
    padding: 0,
  },
};
