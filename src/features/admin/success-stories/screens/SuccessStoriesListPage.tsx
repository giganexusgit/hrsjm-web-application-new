import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Award,
} from 'lucide-react';
import { successStoriesService } from '../services/successStoriesService';
import type {
  SuccessStoryFormState,
  SuccessStoryItem,
  SuccessStoryStatsSummary,
  SuccessStoryStatus,
} from '../types/successStory.types';
import { SuccessStoryPreviewModal } from '../components/SuccessStoryPreviewModal';

function itemToPreviewForm(item: SuccessStoryItem): Partial<SuccessStoryFormState> {
  return {
    beneficiary_name: item.beneficiary_name || '',
    is_anonymous: item.is_anonymous,
    photograph_url: item.photograph_url,
    story_title: item.story_title,
    location: item.location || '',
    short_testimonial: item.short_testimonial,
    full_story_content: item.full_story_content || '',
    problem_faced: item.problem_faced || '',
    hrsjm_support: item.hrsjm_support || '',
    positive_changes: item.positive_changes || '',
    is_featured: item.is_featured,
    published_at: item.published_at || item.created_at,
  };
}

export const SuccessStoriesListPage: React.FC = () => {
  const navigate = useNavigate();
  const [stories, setStories] = useState<SuccessStoryItem[]>([]);
  const [stats, setStats] = useState<SuccessStoryStatsSummary>({
    total: 0,
    published: 0,
    drafts: 0,
    pending: 0,
  });
  const [statusFilter, setStatusFilter] = useState<SuccessStoryStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<SuccessStoryItem | null>(null);

  const loadStories = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    try {
      const res = await successStoriesService.list({
        status: statusFilter,
        search,
      });
      setStories(res.items || []);
      if (res.stats) setStats(res.stats);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to load success stories.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const handlePublish = async (item: SuccessStoryItem) => {
    setActionError(null);
    try {
      await successStoriesService.publish(item.id);
      await loadStories();
    } catch (err: any) {
      setActionError(
        err?.message ||
          'Cannot publish without beneficiary consent confirmation. Edit the story to confirm consent first.',
      );
    }
  };

  const handleUnpublish = async (item: SuccessStoryItem) => {
    setActionError(null);
    try {
      await successStoriesService.unpublish(item.id);
      await loadStories();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to unpublish story.');
    }
  };

  const handleDelete = async (item: SuccessStoryItem) => {
    if (!window.confirm(`Delete "${item.story_title}"? This action cannot be undone.`)) {
      return;
    }
    setActionError(null);
    try {
      await successStoriesService.remove(item.id);
      await loadStories();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete story.');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <div>
          <h1 style={styles.title}>Success Stories</h1>
          <p style={styles.subtitle}>
            Manage beneficiary stories displayed on the public /success-stories page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/success-stories/create')}
          style={styles.addBtn}
        >
          <Plus size={16} />
          <span>Add New Story</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Stories</div>
          <div style={styles.statValue}>{stats.total}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Published Stories</div>
          <div style={{ ...styles.statValue, color: '#15803D' }}>{stats.published}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Draft Stories</div>
          <div style={{ ...styles.statValue, color: '#475569' }}>{stats.drafts}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Pending Stories</div>
          <div style={{ ...styles.statValue, color: '#B45309' }}>{stats.pending}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={styles.filterBar}>
        <div style={styles.tabGroup}>
          {(['ALL', 'PUBLISHED', 'DRAFT', 'PENDING'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                ...styles.tabBtn,
                ...(statusFilter === tab ? styles.tabBtnActive : {}),
              }}
            >
              {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div style={styles.searchWrap}>
          <Search size={15} color="#64748B" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, beneficiary or statement..."
            style={styles.searchInput}
          />
        </div>
      </div>

      {actionError && <div style={styles.errorBanner}>{actionError}</div>}

      {/* Table */}
      <div style={styles.tableCard}>
        {loading ? (
          <div style={styles.emptyState}>Loading success stories...</div>
        ) : stories.length === 0 ? (
          <div style={styles.emptyState}>
            No success stories found. Click &ldquo;Add New Story&rdquo; to create one.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Photo</th>
                  <th style={styles.th}>Story Title &amp; Statement</th>
                  <th style={styles.th}>Beneficiary</th>
                  <th style={styles.th}>Order</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Created</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stories.map((item) => {
                  const statusColor =
                    item.status === 'PUBLISHED'
                      ? { bg: '#DCFCE7', text: '#166534' }
                      : item.status === 'PENDING'
                        ? { bg: '#FEF3C7', text: '#92400E' }
                        : { bg: '#F1F5F9', text: '#475569' };

                  return (
                    <tr key={item.id} style={styles.tr}>
                      <td style={styles.td}>
                        {item.photograph_url ? (
                          <img
                            src={item.photograph_url}
                            alt={item.story_title}
                            style={styles.thumb}
                          />
                        ) : (
                          <div style={styles.thumbFallback}>No Photo</div>
                        )}
                      </td>
                      <td style={styles.td}>
                        <div style={styles.storyTitleCell}>
                          <span>{item.story_title}</span>
                          {item.is_featured && (
                            <span style={styles.featuredTag}>
                              <Award size={11} /> Featured
                            </span>
                          )}
                        </div>
                        <div style={styles.statementText}>{item.short_testimonial}</div>
                      </td>
                      <td style={styles.td}>
                        <div style={styles.beneficiaryText}>
                          {item.is_anonymous
                            ? 'Anonymous'
                            : item.beneficiary_name || '—'}
                        </div>
                        {item.location && (
                          <div style={styles.locationSub}>{item.location}</div>
                        )}
                      </td>
                      <td style={styles.td}>{item.display_order}</td>
                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.statusBadge,
                            backgroundColor: statusColor.bg,
                            color: statusColor.text,
                          }}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {new Date(item.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td style={styles.td}>
                        <div style={styles.actionsWrap}>
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            style={styles.iconBtn}
                            title="View Story"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/success-stories/${item.id}/edit`)}
                            style={styles.iconBtn}
                            title="Edit Story"
                          >
                            <Edit2 size={14} />
                          </button>
                          {item.status !== 'PUBLISHED' ? (
                            <button
                              type="button"
                              onClick={() => handlePublish(item)}
                              style={{ ...styles.textActionBtn, color: '#15803D' }}
                              title="Publish"
                            >
                              <CheckCircle2 size={14} />
                              <span>Publish</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUnpublish(item)}
                              style={{ ...styles.textActionBtn, color: '#B45309' }}
                              title="Unpublish"
                            >
                              <XCircle size={14} />
                              <span>Unpublish</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            style={{ ...styles.iconBtn, color: '#DC2626' }}
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewItem && (
        <SuccessStoryPreviewModal
          isOpen={Boolean(previewItem)}
          story={itemToPreviewForm(previewItem)}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  title: {
    margin: 0,
    fontSize: '22px',
    fontWeight: 600,
    color: '#011F39',
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: '13.5px',
    color: '#64748B',
  },
  addBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '10px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#011F39',
    color: '#FFFFFF',
    fontSize: '13.5px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '14px',
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '16px 18px',
  },
  statLabel: {
    fontSize: '12.5px',
    fontWeight: 500,
    color: '#64748B',
  },
  statValue: {
    marginTop: '6px',
    fontSize: '24px',
    fontWeight: 600,
    color: '#011F39',
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  tabGroup: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  tabBtn: {
    padding: '7px 14px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#334155',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  tabBtnActive: {
    backgroundColor: '#011F39',
    borderColor: '#011F39',
    color: '#FFFFFF',
  },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 12px',
    height: '38px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    minWidth: '260px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    fontSize: '13px',
    width: '100%',
    color: '#0F172A',
  },
  errorBanner: {
    padding: '12px 14px',
    borderRadius: '8px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#B91C1C',
    fontSize: '13px',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    overflow: 'hidden',
  },
  emptyState: {
    padding: '40px 20px',
    textAlign: 'center',
    color: '#64748B',
    fontSize: '14px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13.5px',
  },
  th: {
    textAlign: 'left',
    padding: '12px 14px',
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
    fontSize: '12px',
    fontWeight: 600,
    color: '#475569',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #F1F5F9',
  },
  td: {
    padding: '12px 14px',
    verticalAlign: 'middle',
    color: '#1E293B',
  },
  thumb: {
    width: '54px',
    height: '42px',
    borderRadius: '6px',
    objectFit: 'cover',
    display: 'block',
  },
  thumbFallback: {
    width: '54px',
    height: '42px',
    borderRadius: '6px',
    backgroundColor: '#F1F5F9',
    color: '#94A3B8',
    fontSize: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyTitleCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: 600,
    color: '#011F39',
  },
  featuredTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '3px',
    padding: '2px 7px',
    borderRadius: '999px',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: '11px',
    fontWeight: 600,
  },
  statementText: {
    marginTop: '3px',
    fontSize: '12.5px',
    color: '#64748B',
    maxWidth: '320px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  beneficiaryText: {
    fontWeight: 500,
    color: '#0F172A',
  },
  locationSub: {
    fontSize: '12px',
    color: '#64748B',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '4px 9px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 600,
  },
  actionsWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  iconBtn: {
    padding: '6px',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    color: '#334155',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  },
  textActionBtn: {
    padding: '5px 8px',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
  },
};
