import React from 'react';
import { X, MapPin, Award, Calendar } from 'lucide-react';
import type { SuccessStoryFormState } from '../types/successStory.types';

interface SuccessStoryPreviewModalProps {
  isOpen: boolean;
  story: Partial<SuccessStoryFormState>;
  onClose: () => void;
}

function stripTagsToParagraphs(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .replace(/<\/(p|div|li|h[1-6]|br)\s*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export const SuccessStoryPreviewModal: React.FC<SuccessStoryPreviewModalProps> = ({
  isOpen,
  story,
  onClose,
}) => {
  if (!isOpen) return null;

  const displayName = story.is_anonymous
    ? 'Anonymous Beneficiary'
    : story.beneficiary_name?.trim() || 'Beneficiary';

  return (
    <div style={styles.overlay} onClick={onClose} role="dialog" aria-modal="true">
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} style={styles.closeBtn} aria-label="Close">
          <X size={18} />
        </button>

        {story.photograph_url ? (
          <img
            src={story.photograph_url}
            alt={story.story_title || 'Beneficiary photograph'}
            style={styles.heroImg}
          />
        ) : (
          <div style={styles.noPhoto}>No photograph uploaded</div>
        )}

        <div style={styles.body}>
          <div style={styles.metaRow}>
            <span style={styles.nameBadge}>{displayName}</span>
            {story.is_featured && (
              <span style={styles.featuredBadge}>
                <Award size={12} /> Featured Story
              </span>
            )}
            {story.location && (
              <span style={styles.metaItem}>
                <MapPin size={13} /> {story.location}
              </span>
            )}
            {story.published_at && (
              <span style={styles.metaItem}>
                <Calendar size={13} />{' '}
                {new Date(story.published_at).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            )}
          </div>

          <h2 style={styles.title}>{story.story_title || 'Untitled Success Story'}</h2>

          {story.short_testimonial && (
            <blockquote style={styles.quote}>&ldquo;{story.short_testimonial}&rdquo;</blockquote>
          )}

          {story.full_story_content && (
            <div style={styles.section}>
              <h4 style={styles.sectionHeading}>Full Story</h4>
              {stripTagsToParagraphs(story.full_story_content).map((p, i) => (
                <p key={i} style={styles.paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}

          {story.problem_faced && (
            <div style={styles.section}>
              <h4 style={styles.sectionHeading}>What Problem Was Faced</h4>
              {stripTagsToParagraphs(story.problem_faced).map((p, i) => (
                <p key={i} style={styles.paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}

          {story.hrsjm_support && (
            <div style={styles.section}>
              <h4 style={styles.sectionHeading}>How HRSJM Supported</h4>
              {stripTagsToParagraphs(story.hrsjm_support).map((p, i) => (
                <p key={i} style={styles.paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}

          {story.positive_changes && (
            <div style={styles.section}>
              <h4 style={styles.sectionHeading}>Positive Changes After Support</h4>
              {stripTagsToParagraphs(story.positive_changes).map((p, i) => (
                <p key={i} style={styles.paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(1, 31, 57, 0.72)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
  },
  modal: {
    position: 'relative',
    width: 'min(100%, 720px)',
    maxHeight: '90vh',
    overflowY: 'auto',
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    boxShadow: '0 24px 60px rgba(1, 31, 57, 0.35)',
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'rgba(1, 31, 57, 0.8)',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  heroImg: {
    width: '100%',
    height: '260px',
    objectFit: 'cover',
    display: 'block',
  },
  noPhoto: {
    width: '100%',
    height: '160px',
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: 500,
  },
  body: {
    padding: '22px 26px 28px',
  },
  metaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px',
  },
  nameBadge: {
    padding: '4px 10px',
    borderRadius: '999px',
    backgroundColor: '#FEF3C7',
    color: '#011F39',
    fontSize: '12px',
    fontWeight: 600,
  },
  featuredBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 10px',
    borderRadius: '999px',
    backgroundColor: '#011F39',
    color: '#FAD465',
    fontSize: '12px',
    fontWeight: 600,
  },
  metaItem: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12.5px',
    color: '#64748B',
  },
  title: {
    margin: '0 0 12px',
    fontSize: '22px',
    fontWeight: 600,
    color: '#011F39',
  },
  quote: {
    margin: '0 0 18px',
    padding: '12px 16px',
    borderLeft: '4px solid #FAD465',
    backgroundColor: '#F8FAFC',
    borderRadius: '0 8px 8px 0',
    fontSize: '14.5px',
    lineHeight: 1.6,
    color: '#1E293B',
  },
  section: {
    marginTop: '16px',
  },
  sectionHeading: {
    margin: '0 0 6px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#011F39',
  },
  paragraph: {
    margin: '0 0 8px',
    fontSize: '14px',
    lineHeight: 1.65,
    color: '#334155',
  },
};
