import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Save,
  Send,
  Upload,
  X,
  Bold,
  Italic,
  List,
  ShieldCheck,
} from 'lucide-react';
import type {
  SuccessStoryFormErrors,
  SuccessStoryFormState,
  SuccessStoryStatus,
} from '../types/successStory.types';
import { SuccessStoryPreviewModal } from './SuccessStoryPreviewModal';

interface SuccessStoryFormProps {
  mode: 'create' | 'edit';
  initialState: SuccessStoryFormState;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmit: (form: SuccessStoryFormState, targetStatus?: SuccessStoryStatus) => Promise<void>;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const SuccessStoryForm: React.FC<SuccessStoryFormProps> = ({
  mode,
  initialState,
  isSubmitting,
  onBack,
  onSubmit,
}) => {
  const [form, setForm] = useState<SuccessStoryFormState>(initialState);
  const [errors, setErrors] = useState<SuccessStoryFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fullStoryRef = useRef<HTMLTextAreaElement | null>(null);
  const consentSectionRef = useRef<HTMLElement | null>(null);
  const topBannerRef = useRef<HTMLDivElement | null>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setErrors((prev) => ({
        ...prev,
        photograph_url: 'Please upload a valid JPG, JPEG, PNG, or WEBP image.',
      }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrors((prev) => ({
        ...prev,
        photograph_url: 'Image size must be 5 MB or less.',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photograph_url: reader.result as string }));
        setSelectedFileName(file.name);
        setErrors((prev) => ({ ...prev, photograph_url: undefined }));
      }
    };
    reader.readAsDataURL(file);
  };

  const insertFormatting = (prefix: string, suffix = '') => {
    const el = fullStoryRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const value = form.full_story_content;
    const selected = value.slice(start, end) || 'Text';
    const nextValue = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    setForm((prev) => ({ ...prev, full_story_content: nextValue }));
  };

  const validate = (targetStatus: SuccessStoryStatus): boolean => {
    const errs: SuccessStoryFormErrors = {};
    if (!form.story_title.trim()) {
      errs.story_title = 'Story title is required.';
    }
    if (!form.short_testimonial.trim()) {
      errs.short_testimonial = 'Short personal statement / testimonial is required.';
    }
    if (!form.is_anonymous && !form.beneficiary_name.trim() && targetStatus === 'PUBLISHED') {
      errs.beneficiary_name =
        'Enter the beneficiary name or enable anonymous publication.';
    }
    if (targetStatus === 'PUBLISHED' && !form.consent_confirmed) {
      errs.consent_confirmed =
        'Consent confirmation is mandatory before publishing this story.';
    }
    setErrors(errs);
    const errorMessages = Object.values(errs).filter(Boolean) as string[];
    if (errorMessages.length > 0) {
      setSubmitError(errorMessages[0]);
      if (
        errs.consent_confirmed &&
        !errs.story_title &&
        !errs.short_testimonial &&
        !errs.beneficiary_name
      ) {
        consentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        topBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }
    setSubmitError(null);
    return true;
  };

  const handleSave = async (targetStatus?: SuccessStoryStatus) => {
    const effectiveStatus = targetStatus ?? form.status;
    if (!validate(effectiveStatus)) return;
    setSubmitError(null);
    try {
      await onSubmit({ ...form, status: effectiveStatus }, effectiveStatus);
    } catch (err: any) {
      const status = err?.status || err?.response?.status;
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to save success story.';
      if (status === 404) {
        setSubmitError(
          'Backend API returned 404 (/api/v1/success-stories not found). Please deploy the updated HRSJM-back-api and run migrations on the server.',
        );
      } else {
        setSubmitError(Array.isArray(msg) ? msg.join(', ') : String(msg));
      }
      topBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        <button type="button" onClick={onBack} style={styles.backBtn}>
          <ArrowLeft size={16} />
          <span>Back to Success Stories</span>
        </button>

        <div style={styles.topActions}>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            style={styles.secondaryBtn}
            disabled={isSubmitting}
          >
            <Eye size={15} />
            <span>Preview Story</span>
          </button>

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
            onClick={() =>
              handleSave(mode === 'create' ? 'PUBLISHED' : form.status === 'DRAFT' ? 'PUBLISHED' : form.status)
            }
            style={styles.primaryBtn}
            disabled={isSubmitting}
          >
            <Send size={15} />
            <span>
              {isSubmitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Publish Story'
                  : form.status === 'PUBLISHED'
                    ? 'Update Published Story'
                    : 'Publish Story'}
            </span>
          </button>
        </div>
      </div>

      <div style={styles.headerBlock}>
        <h1 style={styles.pageTitle}>
          {mode === 'create' ? 'Add New Success Story' : 'Edit Success Story'}
        </h1>
        <p style={styles.pageSubtitle}>
          Document real beneficiary impact stories with verified publication consent.
        </p>
      </div>

      {submitError && (
        <div ref={topBannerRef} style={styles.errorBanner} role="alert">
          {submitError}
        </div>
      )}

      <div style={styles.formStack}>
        {/* A. Beneficiary Information */}
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>A. Beneficiary Information</h2>
            <p style={styles.sectionDesc}>
              Beneficiary identity, photograph, headline and personal testimonial.
            </p>
          </div>

          <div style={styles.twoCol}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>
                Beneficiary Name {!form.is_anonymous && <span style={styles.req}>*</span>}
              </label>
              <input
                type="text"
                value={form.beneficiary_name}
                disabled={form.is_anonymous}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, beneficiary_name: e.target.value }))
                }
                placeholder={
                  form.is_anonymous
                    ? 'Hidden (Anonymous publication enabled)'
                    : 'e.g. Sunita Devi'
                }
                style={{
                  ...styles.input,
                  backgroundColor: form.is_anonymous ? '#F1F5F9' : '#FFFFFF',
                }}
              />
              {errors.beneficiary_name && (
                <span style={styles.errorText}>{errors.beneficiary_name}</span>
              )}
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Location (City / State)</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="e.g. Mumbai, Maharashtra"
                style={styles.input}
              />
            </div>
          </div>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={form.is_anonymous}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_anonymous: e.target.checked }))
              }
              style={{ width: '16px', height: '16px' }}
            />
            <span style={styles.checkboxLabel}>
              Publish anonymously (hide beneficiary name on the public website)
            </span>
          </label>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              Story Title <span style={styles.req}>*</span>
            </label>
            <input
              type="text"
              value={form.story_title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, story_title: e.target.value }))
              }
              placeholder="e.g. From Silence to Strength"
              style={styles.input}
            />
            {errors.story_title && (
              <span style={styles.errorText}>{errors.story_title}</span>
            )}
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              Short Personal Statement / Testimonial <span style={styles.req}>*</span>
            </label>
            <textarea
              rows={3}
              value={form.short_testimonial}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, short_testimonial: e.target.value }))
              }
              placeholder="e.g. HRSJM gave me a voice and a new future."
              style={styles.textarea}
            />
            {errors.short_testimonial && (
              <span style={styles.errorText}>{errors.short_testimonial}</span>
            )}
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Beneficiary Photograph</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              style={{ display: 'none' }}
            />
            <div style={styles.uploadRow}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={styles.uploadBtn}
              >
                <Upload size={15} />
                <span>{form.photograph_url ? 'Replace Photograph' : 'Upload Photograph'}</span>
              </button>
              <span style={styles.hintText}>
                {selectedFileName || 'JPG, JPEG, PNG, or WEBP (max 5 MB)'}
              </span>
            </div>
            {errors.photograph_url && (
              <span style={styles.errorText}>{errors.photograph_url}</span>
            )}

            {form.photograph_url && (
              <div style={styles.previewWrap}>
                <img
                  src={form.photograph_url}
                  alt="Beneficiary preview"
                  style={styles.previewImage}
                />
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, photograph_url: null }));
                    setSelectedFileName('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={styles.removePhotoBtn}
                  title="Remove photograph"
                >
                  <X size={14} color="#FFFFFF" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* B. Story Content */}
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>B. Story Content</h2>
            <p style={styles.sectionDesc}>
              Detailed impact narrative shown when visitors click Read More.
            </p>
          </div>

          <div style={styles.fieldGroup}>
            <div style={styles.toolbarRow}>
              <label style={styles.label}>Full Story / Detailed Description</label>
              <div style={styles.toolbar}>
                <button
                  type="button"
                  onClick={() => insertFormatting('<strong>', '</strong>')}
                  style={styles.toolBtn}
                  title="Bold"
                >
                  <Bold size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('<em>', '</em>')}
                  style={styles.toolBtn}
                  title="Italic"
                >
                  <Italic size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n• ')}
                  style={styles.toolBtn}
                  title="Bullet item"
                >
                  <List size={13} />
                </button>
              </div>
            </div>
            <textarea
              ref={fullStoryRef}
              rows={5}
              value={form.full_story_content}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, full_story_content: e.target.value }))
              }
              placeholder="Write the complete journey and background of the beneficiary..."
              style={styles.textarea}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>What problem did the person face?</label>
            <textarea
              rows={3}
              value={form.problem_faced}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, problem_faced: e.target.value }))
              }
              placeholder="Describe the legal, social, or economic challenge faced..."
              style={styles.textarea}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>How did HRSJM support them?</label>
            <textarea
              rows={3}
              value={form.hrsjm_support}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, hrsjm_support: e.target.value }))
              }
              placeholder="Describe legal aid, counseling, advocacy, or relief provided by HRSJM..."
              style={styles.textarea}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              What positive changes happened after receiving support?
            </label>
            <textarea
              rows={3}
              value={form.positive_changes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, positive_changes: e.target.value }))
              }
              placeholder="Describe the outcome and long-term impact..."
              style={styles.textarea}
            />
          </div>
        </section>

        {/* C. Publication Settings */}
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>C. Publication Settings</h2>
            <p style={styles.sectionDesc}>
              Control visibility, featured placement, display order and date.
            </p>
          </div>

          <div style={styles.fourCol}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Publish Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as SuccessStoryStatus,
                  }))
                }
                style={styles.input}
              >
                <option value="DRAFT">Draft</option>
                <option value="PENDING">Pending Review</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Featured Story</label>
              <select
                value={form.is_featured ? 'YES' : 'NO'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_featured: e.target.value === 'YES' }))
                }
                style={styles.input}
              >
                <option value="NO">No</option>
                <option value="YES">Yes</option>
              </select>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Display Order</label>
              <input
                type="number"
                min={0}
                value={form.display_order}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    display_order: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Story Publication Date</label>
              <input
                type="date"
                value={form.published_at}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, published_at: e.target.value }))
                }
                style={styles.input}
              />
            </div>
          </div>
        </section>

        {/* D. Consent and Privacy */}
        <section ref={consentSectionRef} style={styles.consentCard}>
          <div style={styles.consentHeader}>
            <ShieldCheck size={18} color="#011F39" />
            <h2 style={styles.sectionTitle}>D. Consent and Privacy</h2>
          </div>
          <label style={styles.consentCheckboxRow}>
            <input
              type="checkbox"
              checked={form.consent_confirmed}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, consent_confirmed: e.target.checked }));
                if (e.target.checked) {
                  setErrors((prev) => ({ ...prev, consent_confirmed: undefined }));
                }
              }}
              style={{ width: '18px', height: '18px', marginTop: '2px' }}
            />
            <span style={styles.consentText}>
              I confirm that the beneficiary has provided permission to publish their
              photograph, name and personal statement on the HRSJM website.{' '}
              <span style={styles.req}>*</span>
            </span>
          </label>
          {errors.consent_confirmed && (
            <span style={styles.errorText}>{errors.consent_confirmed}</span>
          )}
        </section>

        <div style={styles.bottomActions}>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            style={styles.secondaryBtn}
            disabled={isSubmitting}
          >
            <Eye size={15} />
            <span>Preview Story</span>
          </button>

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
            onClick={() =>
              handleSave(mode === 'create' ? 'PUBLISHED' : form.status === 'DRAFT' ? 'PUBLISHED' : form.status)
            }
            style={styles.primaryBtn}
            disabled={isSubmitting}
          >
            <Send size={15} />
            <span>
              {isSubmitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Publish Story'
                  : form.status === 'PUBLISHED'
                    ? 'Update Published Story'
                    : 'Publish Story'}
            </span>
          </button>
        </div>
      </div>

      <SuccessStoryPreviewModal
        isOpen={previewOpen}
        story={form}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '980px',
    margin: '0 auto',
    padding: '8px 4px 40px',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '18px',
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
  topActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
  },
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
  headerBlock: {
    marginBottom: '18px',
  },
  pageTitle: {
    margin: 0,
    fontSize: '22px',
    fontWeight: 600,
    color: '#011F39',
  },
  pageSubtitle: {
    margin: '4px 0 0',
    fontSize: '13.5px',
    color: '#64748B',
  },
  formStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '20px 22px',
  },
  consentCard: {
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    borderRadius: '12px',
    padding: '18px 22px',
  },
  consentHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '10px',
  },
  sectionHeader: {
    marginBottom: '16px',
    paddingBottom: '10px',
    borderBottom: '1px solid #F1F5F9',
  },
  sectionTitle: {
    margin: 0,
    fontSize: '15.5px',
    fontWeight: 600,
    color: '#011F39',
  },
  sectionDesc: {
    margin: '3px 0 0',
    fontSize: '13px',
    color: '#64748B',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '14px',
  },
  fourCol: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '14px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginBottom: '14px',
  },
  label: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#1E293B',
  },
  req: {
    color: '#DC2626',
  },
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
    resize: 'vertical',
    fontFamily: 'inherit',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '14px',
    cursor: 'pointer',
  },
  checkboxLabel: {
    fontSize: '13px',
    color: '#334155',
  },
  consentCheckboxRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    cursor: 'pointer',
  },
  consentText: {
    fontSize: '13.5px',
    lineHeight: 1.5,
    color: '#011F39',
    fontWeight: 500,
  },
  uploadRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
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
  hintText: {
    fontSize: '12.5px',
    color: '#64748B',
  },
  previewWrap: {
    position: 'relative',
    display: 'inline-block',
    marginTop: '8px',
    borderRadius: '10px',
    overflow: 'hidden',
    border: '1px solid #CBD5E1',
    width: 'fit-content',
  },
  previewImage: {
    display: 'block',
    maxHeight: '180px',
    maxWidth: '100%',
    objectFit: 'cover',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  toolbarRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
  },
  toolbar: {
    display: 'inline-flex',
    gap: '4px',
  },
  toolBtn: {
    padding: '4px 8px',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#F8FAFC',
    color: '#334155',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  },
  errorText: {
    fontSize: '12px',
    color: '#DC2626',
    marginTop: '2px',
  },
  errorBanner: {
    marginBottom: '16px',
    padding: '12px 16px',
    borderRadius: '8px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#B91C1C',
    fontSize: '13.5px',
    fontWeight: 500,
  },
  bottomActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: '10px',
    paddingTop: '6px',
  },
};
