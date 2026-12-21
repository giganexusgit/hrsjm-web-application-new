import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { whistleblowerLettersService } from '../services/whistleblowerLettersService';
import type {
  WhistleblowerLetterItem,
  WhistleblowerLetterStatus,
} from '../types/whistleblowerLetter.types';

export const WhistleblowerLettersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [letters, setLetters] = useState<WhistleblowerLetterItem[]>([]);
  const [stats, setStats] = useState({ total: 0, published: 0, drafts: 0 });
  const [statusFilter, setStatusFilter] = useState<WhistleblowerLetterStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLetters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await whistleblowerLettersService.list({
        status: statusFilter,
        search,
      });
      setLetters(res.items || []);
      if (res.stats) setStats(res.stats);
    } catch (err: any) {
      setError(err?.message || 'Unable to load whistleblower letters.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadLetters();
  }, [loadLetters]);

  const handleToggleStatus = async (item: WhistleblowerLetterItem) => {
    const nextStatus: WhistleblowerLetterStatus =
      item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await whistleblowerLettersService.update(item.id, { status: nextStatus });
      await loadLetters();
    } catch (err: any) {
      setError(err?.message || 'Failed to update letter status.');
    }
  };

  const handleDelete = async (item: WhistleblowerLetterItem) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await whistleblowerLettersService.remove(item.id);
      await loadLetters();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete letter.');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <div>
          <h1 style={styles.title}>Whistleblower Desk</h1>
          <p style={styles.subtitle}>
            Publish, edit, and remove official letters shown on /whistleblower-desk.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/whistleblower-desk/create')}
          style={styles.addBtn}
        >
          <Plus size={16} />
          <span>Add Letter</span>
        </button>
      </div>

      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Letters</div>
          <div style={styles.statValue}>{stats.total}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Published</div>
          <div style={{ ...styles.statValue, color: '#0F766E' }}>{stats.published}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Drafts</div>
          <div style={{ ...styles.statValue, color: '#475569' }}>{stats.drafts}</div>
        </div>
      </div>

      <div style={styles.filterBar}>
        <div style={styles.tabGroup}>
          {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                ...styles.tabBtn,
                ...(statusFilter === tab ? styles.tabBtnActive : {}),
              }}
            >
              {tab === 'ALL' ? 'All' : tab === 'PUBLISHED' ? 'Published' : 'Drafts'}
            </button>
          ))}
        </div>

        <div style={styles.searchWrap}>
          <Search size={15} color="#64748B" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search letters..."
            style={styles.searchInput}
          />
        </div>
      </div>

      {error && <div style={styles.errorBanner}>{error}</div>}

      <div style={styles.tableCard}>
        {loading ? (
          <div style={styles.emptyState}>Loading whistleblower letters...</div>
        ) : letters.length === 0 ? (
          <div style={styles.emptyState}>No whistleblower letters found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Title &amp; Summary</th>
                  <th style={styles.th}>Reference</th>
                  <th style={styles.th}>PDF</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Published Date</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {letters.map((item) => (
                  <tr key={item.id} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={{ fontWeight: 600, color: '#011F39' }}>{item.title}</div>
                      <div style={styles.desc}>{item.short_description}</div>
                    </td>
                    <td style={styles.td}>{item.reference_number || '—'}</td>
                    <td style={styles.td}>
                      {item.pdf_url ? (
                        <span style={styles.pdfTag}>
                          <FileText size={13} /> Attached
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.badge,
                          backgroundColor:
                            item.status === 'PUBLISHED' ? '#DCFCE7' : '#F1F5F9',
                          color: item.status === 'PUBLISHED' ? '#166534' : '#475569',
                        }}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {new Date(item.published_at || item.created_at).toLocaleDateString(
                        'en-IN',
                        { day: '2-digit', month: 'short', year: 'numeric' },
                      )}
                    </td>
                    <td style={styles.td}>
                      <div style={styles.actionsWrap}>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/admin/whistleblower-desk/${item.id}/edit`)
                          }
                          style={styles.iconBtn}
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          style={{
                            ...styles.textBtn,
                            color: item.status === 'PUBLISHED' ? '#B45309' : '#15803D',
                          }}
                        >
                          {item.status === 'PUBLISHED' ? (
                            <>
                              <XCircle size={14} /> <span>Unpublish</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={14} /> <span>Publish</span>
                            </>
                          )}
                        </button>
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '18px' },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  title: { margin: 0, fontSize: '22px', fontWeight: 600, color: '#011F39' },
  subtitle: { margin: '4px 0 0', fontSize: '13.5px', color: '#64748B' },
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
  statLabel: { fontSize: '12.5px', fontWeight: 500, color: '#64748B' },
  statValue: { marginTop: '6px', fontSize: '24px', fontWeight: 600, color: '#011F39' },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  tabGroup: { display: 'flex', gap: '6px' },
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
  tabBtnActive: { backgroundColor: '#011F39', borderColor: '#011F39', color: '#FFFFFF' },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 12px',
    height: '38px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    minWidth: '240px',
  },
  searchInput: { border: 'none', outline: 'none', fontSize: '13px', width: '100%' },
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
  emptyState: { padding: '40px 20px', textAlign: 'center', color: '#64748B' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' },
  th: {
    textAlign: 'left',
    padding: '12px 14px',
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
    fontSize: '12px',
    fontWeight: 600,
    color: '#475569',
  },
  tr: { borderBottom: '1px solid #F1F5F9' },
  td: { padding: '12px 14px', verticalAlign: 'middle', color: '#1E293B' },
  desc: {
    marginTop: '3px',
    fontSize: '12.5px',
    color: '#64748B',
    maxWidth: '340px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  pdfTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12px',
    color: '#0F766E',
    fontWeight: 500,
  },
  badge: {
    display: 'inline-block',
    padding: '4px 9px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 600,
  },
  actionsWrap: { display: 'flex', alignItems: 'center', gap: '6px' },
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
  textBtn: {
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
