import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  FileText,
  FileCheck2,
  MessageSquare,
  Search,
  Pencil,
  Upload,
  Eye,
  AlertCircle,
  Loader2,
  Trash2,
  Globe,
  EyeOff,
} from 'lucide-react';
import { petitionsService } from '../services/petitionsService';
import {
  PETITION_CATEGORIES,
  type PetitionItem,
  type PetitionsStats,
} from '../types/petitions.types';
import { UploadReplyModal } from '../components/UploadReplyModal';

const formatShares = (count: number): string => {
  if (!count || count <= 0) return '0 Shares';
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k Shares`;
  }
  return `${count} Shares`;
};

export const AdminPetitionsDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [petitions, setPetitions] = useState<PetitionItem[]>([]);
  const [stats, setStats] = useState<PetitionsStats>({
    totalPetitions: 0,
    activePetitions: 0,
    draftPetitions: 0,
    lettersUploaded: 0,
    departmentReplies: 0,
  });
  const [categories, setCategories] = useState<string[]>([...PETITION_CATEGORIES.slice(0, 4)]);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replyModalPetition, setReplyModalPetition] = useState<PetitionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PetitionItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPetitions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await petitionsService.listAdmin({
        search: search.trim() || undefined,
        category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
        sort: sortOrder,
        limit: 50,
      });
      setPetitions(res.items || []);
      if (res.stats) setStats(res.stats);
      if (res.categories && res.categories.length > 0) {
        const merged = Array.from(
          new Set([
            ...res.categories,
            'Tribal Rights',
            'Mob Violence',
            'Civil Rights',
            'Caste Discrimination',
          ]),
        );
        setCategories(merged);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load petitions from server.');
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPetitions();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadPetitions]);

  const handleViewLive = (petition: PetitionItem) => {
    if (petition.status !== 'PUBLISHED') {
      setError(
        `Petition "${petition.title}" is currently ${petition.status}. Publish it first to view live on the public website.`,
      );
      return;
    }
    const target = `/petitions/${petition.slug || petition.id}`;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await petitionsService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadPetitions();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete petition.');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (petition: PetitionItem) => {
    if (busyId) return;
    const nextStatus = petition.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    setBusyId(petition.id);
    setError(null);
    try {
      await petitionsService.updateStatus(petition.id, nextStatus);
      await loadPetitions();
    } catch (err: any) {
      setError(err?.message || 'Failed to update petition status.');
    } finally {
      setBusyId(null);
    }
  };

  const chipCategories = categories.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Page Title & Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52]">
            Petitions
          </h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Create and manage petitions, official letters, and department replies
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/petitions/create')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAD465] hover:bg-[#E9B82E] active:bg-[#C9971A] text-[#011F39] text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Create New Petition</span>
        </button>
      </div>

      {/* 3 Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#DCE4EC] border-t-4 border-t-[#06294D] p-5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#EDF2F7] text-[#06294D] flex items-center justify-center mb-3">
            <FileText size={18} />
          </div>
          <div className="text-2xl font-extrabold text-[#0B2F52]">
            {stats.totalPetitions.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-bold text-[#34516D] mt-0.5">Total Petitions</div>
          <div className="text-[11px] text-[#718096] mt-0.5">
            {stats.activePetitions} Active on website
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE4EC] border-t-4 border-t-[#FAD465] p-5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#FFF9E6] text-[#C9971A] flex items-center justify-center mb-3">
            <FileCheck2 size={18} />
          </div>
          <div className="text-2xl font-extrabold text-[#0B2F52]">
            {stats.lettersUploaded.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-bold text-[#34516D] mt-0.5">Letters Uploaded</div>
          <div className="text-[11px] text-[#C9971A] mt-0.5">Submitted to authorities</div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE4EC] border-t-4 border-t-[#94A3B8] p-5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#EDF2F7] text-[#34516D] flex items-center justify-center mb-3">
            <MessageSquare size={18} />
          </div>
          <div className="text-2xl font-extrabold text-[#0B2F52]">
            {stats.departmentReplies.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-bold text-[#34516D] mt-0.5">Department Replies</div>
          <div className="text-[11px] text-[#718096] mt-0.5">Proof documents attached</div>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar + Table Container */}
      <div className="bg-white rounded-2xl border border-[#DCE4EC] shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-[#DBE5EE] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              {/* Search Box */}
              <div className="relative flex-1 max-w-sm">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#718096]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search petitions, reference numbers..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#06294D]"
                />
              </div>

              {/* Category Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#718096]">Filter:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] bg-white focus:outline-none focus:border-[#06294D] cursor-pointer"
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sort By */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#718096]">Sort by:</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                className="px-3 py-2 rounded-xl border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] bg-white focus:outline-none focus:border-[#06294D] cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {chipCategories.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#06294D] text-[#FAD465] border-[#06294D]'
                      : 'bg-white text-[#34516D] border-[#DCE4EC] hover:border-[#06294D]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="m-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {error.toLowerCase().includes('token') || error.toLowerCase().includes('unauthorized') ? (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="px-2.5 py-1 rounded-lg bg-[#06294D] text-[#FAD465] font-bold cursor-pointer"
                >
                  Sign In
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-700 font-bold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DBE5EE] bg-[#FAF7F0]/60 text-[10px] font-bold uppercase tracking-wider text-[#718096]">
                <th className="py-3 px-5">Petition Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Letters & Replies</th>
                <th className="py-3 px-4">Total Shares</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBE5EE]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-[#718096]">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin text-[#06294D]" />
                      <span>Loading petitions...</span>
                    </div>
                  </td>
                </tr>
              ) : petitions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-[#718096]">
                    No petitions found matching your criteria. Click{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/admin/petitions/create')}
                      className="text-[#06294D] font-bold underline cursor-pointer"
                    >
                      Create New Petition
                    </button>{' '}
                    to add one.
                  </td>
                </tr>
              ) : (
                petitions.map((petition) => (
                  <tr key={petition.id} className="hover:bg-[#FAF7F0]/70 transition">
                    <td className="py-4 px-5 max-w-md">
                      <div className="text-xs font-bold text-[#0B2F52] leading-snug">
                        {petition.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[11px] text-[#718096]">
                          Ref: {petition.reference_number}
                        </span>
                        {petition.status !== 'PUBLISHED' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            {petition.status}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-xs text-[#34516D] font-medium whitespace-nowrap">
                      {petition.category}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="text-xs font-bold text-[#0B2F52]">
                        {petition.total_pages || 0}{' '}
                        {(petition.total_pages || 0) === 1 ? 'Page' : 'Pages'}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          petition.replies_count > 0 ? 'text-[#34516D]' : 'text-[#718096]'
                        }`}
                      >
                        {petition.replies_count > 0
                          ? `${petition.replies_count} ${
                              petition.replies_count === 1 ? 'Reply Attached' : 'Replies Attached'
                            }`
                          : 'Awaiting Reply'}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-xs font-bold text-[#0B2F52] whitespace-nowrap">
                      {formatShares(petition.shares_count)}
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/petitions/${petition.id}/edit`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-[11px] font-semibold transition cursor-pointer"
                        >
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setReplyModalPetition(petition)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-[11px] font-semibold transition cursor-pointer"
                        >
                          <Upload size={12} />
                          <span>Upload Reply</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleViewLive(petition)}
                          disabled={petition.status !== 'PUBLISHED'}
                          title={
                            petition.status === 'PUBLISHED'
                              ? 'Open live public petition'
                              : 'Publish petition to view live'
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-[11px] font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Eye size={12} />
                          <span>View Live</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === petition.id}
                          onClick={() => handleToggleStatus(petition)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                        >
                          {petition.status === 'PUBLISHED' ? <EyeOff size={12} /> : <Globe size={12} />}
                          <span>{petition.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(petition)}
                          title="Delete petition"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-semibold transition cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Reply / Document Management Modal */}
      {replyModalPetition && (
        <UploadReplyModal
          petition={replyModalPetition}
          onClose={() => setReplyModalPetition(null)}
          onUpdated={loadPetitions}
        />
      )}

      {/* Delete Petition Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#011F39]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DCE4EC] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2F52] font-['Playfair_Display',Georgia,serif]">
                  Delete Petition
                </h3>
                <p className="text-xs text-[#718096] mt-1 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-[#0B2F52]">{deleteTarget.title}</span> (Ref:{' '}
                  {deleteTarget.reference_number})? This will remove it from the website and admin list.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deleting && <Loader2 size={13} className="animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete Petition'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
