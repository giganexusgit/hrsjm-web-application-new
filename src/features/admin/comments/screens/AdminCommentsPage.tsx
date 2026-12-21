import React, { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  Trash2,
  Search,
  MessageSquare,
  RefreshCw,
  Clock,
} from 'lucide-react';
import {
  commentsService,
  type AdminCommentItem,
  type CommentModuleType,
  type CommentStatus,
  type PostCommentSettingItem,
} from '../services/commentsService';

const MODULE_LABELS: Record<CommentModuleType, string> = {
  EVENT: 'Events',
  NEWS_BLOG: 'News / Blog',
  KNOW_YOUR_RIGHTS: 'Know Your Rights',
  WHAT_HRSJM_DOES: 'What HRSJM Does',
};

const STATIC_POST_PRESETS: Array<{
  module_type: CommentModuleType;
  post_id: string;
  post_title: string;
}> = [
  { module_type: 'WHAT_HRSJM_DOES', post_id: 'what-hrsjm-does', post_title: 'What HRSJM Does' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'womens-rights', post_title: "Women's Rights" },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'childrens-rights', post_title: "Children's Rights" },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'labour-rights', post_title: 'Labour Rights' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'rti-transparency', post_title: 'RTI & Transparency' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'consumer-rights', post_title: 'Consumer Rights' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'legal-aid-rights', post_title: 'Legal Aid Rights' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'environmental-rights', post_title: 'Environmental Rights' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'senior-citizen-rights', post_title: 'Senior Citizen Rights' },
  { module_type: 'KNOW_YOUR_RIGHTS', post_id: 'human-rights-police', post_title: 'Human Rights & Police' },
];

export const AdminCommentsPage: React.FC = () => {
  const [comments, setComments] = useState<AdminCommentItem[]>([]);
  const [settings, setSettings] = useState<PostCommentSettingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<CommentStatus | 'ALL'>('ALL');
  const [moduleFilter, setModuleFilter] = useState<CommentModuleType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [commentList, settingList] = await Promise.all([
        commentsService.listAdminComments({
          status: statusFilter,
          module_type: moduleFilter,
          search,
        }),
        commentsService.listPostSettings(),
      ]);
      setComments(commentList);
      setSettings(settingList);
    } catch (err: any) {
      setError(err?.message || 'Unable to load comments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, moduleFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerate = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    try {
      await commentsService.updateCommentStatus(id, status);
      setComments((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    } catch (err: any) {
      setError(err?.message || 'Failed to update comment status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this comment permanently?')) return;
    setBusyId(id);
    try {
      await commentsService.deleteComment(id);
      setComments((prev) => prev.filter((c) => c.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Failed to delete comment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePresetSetting = async (
    module_type: CommentModuleType,
    post_id: string,
    post_title: string,
    nextEnabled: boolean
  ) => {
    const key = `${module_type}:${post_id}`;
    setBusyId(key);
    try {
      const updated = await commentsService.savePostSetting({
        module_type,
        post_id,
        post_title,
        comments_enabled: nextEnabled,
      });
      setSettings((prev) => {
        const idx = prev.findIndex(
          (s) => s.module_type === module_type && s.post_id === post_id
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [updated, ...prev];
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to update post comment setting.');
    } finally {
      setBusyId(null);
    }
  };

  const isSettingEnabled = (module_type: CommentModuleType, post_id: string): boolean => {
    const found = settings.find((s) => s.module_type === module_type && s.post_id === post_id);
    return Boolean(found?.comments_enabled);
  };

  const statusBadgeStyle = (status: CommentStatus): React.CSSProperties => {
    if (status === 'APPROVED') {
      return { backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' };
    }
    if (status === 'REJECTED') {
      return { backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' };
    }
    return { backgroundColor: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' };
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '20px', fontWeight: 600, color: '#0B2F52' }}>
            Comment Management
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#64748B' }}>
            Review, approve, reject, or delete visitor comments and manage post comment settings.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            borderRadius: '6px',
            border: '1px solid #DCE4EC',
            backgroundColor: '#FFFFFF',
            color: '#0B2F52',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '10px',
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: statusFilter === tab ? '1px solid #011F39' : '1px solid #DCE4EC',
                backgroundColor: statusFilter === tab ? '#011F39' : '#FFFFFF',
                color: statusFilter === tab ? '#FFFFFF' : '#34516D',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as CommentModuleType | 'ALL')}
            style={{
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1px solid #DCE4EC',
              fontSize: '13px',
              color: '#0B2F52',
              backgroundColor: '#FFFFFF',
            }}
          >
            <option value="ALL">All Modules</option>
            <option value="EVENT">Events</option>
            <option value="NEWS_BLOG">News / Blog</option>
            <option value="KNOW_YOUR_RIGHTS">Know Your Rights</option>
            <option value="WHAT_HRSJM_DOES">What HRSJM Does</option>
          </select>

          <div style={{ position: 'relative' }}>
            <Search size={14} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px' }} />
            <input
              type="text"
              placeholder="Search name or post title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '7px 12px 7px 30px',
                borderRadius: '6px',
                border: '1px solid #DCE4EC',
                fontSize: '13px',
                width: '220px',
              }}
            />
          </div>
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {/* Comments List */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px 20px' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '15.5px', fontWeight: 600, color: '#0B2F52', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={16} />
          <span>Submitted Comments ({comments.length})</span>
        </h2>

        {loading ? (
          <p style={{ fontSize: '13px', color: '#64748B' }}>Loading comments...</p>
        ) : comments.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#64748B', margin: 0 }}>No comments match the selected filters.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {comments.map((c) => {
              const isBusy = busyId === c.id;
              return (
                <div
                  key={c.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    backgroundColor: '#F8FAFC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '14px', fontWeight: 600, color: '#0B2F52' }}>{c.visitor_name}</span>
                        <span style={{ fontSize: '12px', color: '#64748B' }}>({c.visitor_email})</span>
                        <span
                          style={{
                            ...statusBadgeStyle(c.status),
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {c.status === 'PENDING' && <Clock size={11} />}
                          {c.status === 'APPROVED' && <CheckCircle2 size={11} />}
                          {c.status === 'REJECTED' && <XCircle size={11} />}
                          {c.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px' }}>
                        {MODULE_LABELS[c.module_type]} • Post: <strong>{c.post_title || c.post_id}</strong> •{' '}
                        {new Date(c.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isBusy || c.status === 'APPROVED'}
                        onClick={() => handleModerate(c.id, 'APPROVED')}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: c.status === 'APPROVED' ? '#A7F3D0' : '#059669',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: isBusy || c.status === 'APPROVED' ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || c.status === 'REJECTED'}
                        onClick={() => handleModerate(c.id, 'REJECTED')}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '6px',
                          border: '1px solid #FECACA',
                          backgroundColor: '#FFFFFF',
                          color: '#B91C1C',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: isBusy || c.status === 'REJECTED' ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(c.id)}
                        title="Delete comment"
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#FFFFFF',
                          color: '#64748B',
                          fontSize: '12px',
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: '13.5px', color: '#1E293B', lineHeight: 1.5 }}>
                    {c.content}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Static Modules Comment Settings (Know Your Rights & What HRSJM Does) */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px 20px' }}>
        <h2 style={{ margin: '0 0 4px', fontSize: '15.5px', fontWeight: 600, color: '#0B2F52' }}>
          Comment Settings — Know Your Rights &amp; What HRSJM Does
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: '#64748B' }}>
          Enable or disable comments independently for each Rights page and What HRSJM Does. (Events, News, and Blogs also have this toggle in their create/edit forms.)
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
          {STATIC_POST_PRESETS.map((preset) => {
            const enabled = isSettingEnabled(preset.module_type, preset.post_id);
            const busy = busyId === `${preset.module_type}:${preset.post_id}`;
            return (
              <div
                key={`${preset.module_type}:${preset.post_id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: '#0B2F52' }}>{preset.post_title}</div>
                  <div style={{ fontSize: '11.5px', color: '#64748B' }}>{MODULE_LABELS[preset.module_type]}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  disabled={busy}
                  onClick={() =>
                    handleTogglePresetSetting(
                      preset.module_type,
                      preset.post_id,
                      preset.post_title,
                      !enabled
                    )
                  }
                  style={{
                    position: 'relative',
                    width: '40px',
                    height: '22px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: enabled ? '#011F39' : '#CBD5E1',
                    cursor: busy ? 'not-allowed' : 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: '3px',
                      left: enabled ? '21px' : '3px',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      backgroundColor: enabled ? '#FAD465' : '#FFFFFF',
                      transition: 'left 160ms ease',
                    }}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
