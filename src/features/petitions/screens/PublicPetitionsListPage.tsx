import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Search,
  Share2,
  Eye,
  ArrowRight,
  MessageSquare,
  Check,
  Loader2,
} from 'lucide-react';
import { HrsjmLogo } from '../../../components/common/HrsjmLogo';
import { petitionsService } from '../services/petitionsService';
import { PETITION_CATEGORIES, type PetitionItem } from '../types/petitions.types';

export const PublicPetitionsListPage: React.FC = () => {
  const [petitions, setPetitions] = useState<PetitionItem[]>([]);
  const [categories, setCategories] = useState<string[]>([...PETITION_CATEGORIES]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      petitionsService
        .listPublic({
          search: search.trim() || undefined,
          category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
          sort,
          limit: 50,
        })
        .then((res) => {
          setPetitions(res.items || []);
          if (res.categories && res.categories.length > 0) {
            setCategories(Array.from(new Set([...res.categories, ...PETITION_CATEGORIES])));
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, sort]);

  const handleShare = async (p: PetitionItem) => {
    const url = `${window.location.origin}/petitions/${p.slug || p.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: p.title, text: p.description, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(p.id);
      setTimeout(() => setCopiedId(null), 2000);
      const updated = await petitionsService.trackShare(p.slug || p.id);
      setPetitions((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, shares_count: updated.shares_count } : item,
        ),
      );
    } catch {
      // Ignore share cancellation
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] flex flex-col font-['Inter',sans-serif]">
      {/* Public Header */}
      <header className="bg-[#011F39] text-white border-b border-[#123F68] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/petitions" className="flex items-center gap-3">
            <HrsjmLogo size="sm" variant="light" showWordmark={false} />
            <div>
              <div className="text-sm font-bold font-['Playfair_Display',Georgia,serif] text-white">
                HRSJM
              </div>
              <div className="text-[10px] font-bold tracking-wider text-[#FAD465] uppercase">
                Public Petitions & Legal Advocacy
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link to="/petitions" className="text-[#FAD465] hover:underline">
              Petitions
            </Link>
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-xl bg-[#FAD465] text-[#011F39] font-bold hover:bg-[#E9B82E] transition"
            >
              Portal Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-r from-[#011F39] via-[#06294D] to-[#123F68] text-white py-12 border-b border-[#123F68]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#FAD465] text-[11px] font-bold uppercase tracking-wider mb-3">
            Constitutional & Humanitarian Advocacy
          </span>
          <h1
            style={{ color: '#FFFFFF' }}
            className="text-2xl md:text-4xl font-bold font-['Playfair_Display',Georgia,serif] leading-tight max-w-3xl"
          >
            Official Public Petitions{' '}
            <span className="text-[#FAD465]">&amp; Department Replies</span>
          </h1>
          <p className="text-xs md:text-sm text-blue-100/90 mt-3 max-w-2xl leading-relaxed">
            Browse verified public interest petitions submitted by Human Rights and Social Justice Mission, along with official submission letters and government department replies.
          </p>
        </div>
      </section>

      {/* Filter Bar & List */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-[#DCE4EC] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#718096]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search petitions by title or reference number..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] bg-white"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
              className="px-3 py-2 rounded-xl border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] bg-white"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center text-xs text-[#718096] gap-2">
            <Loader2 size={18} className="animate-spin text-[#06294D]" />
            <span>Loading published petitions...</span>
          </div>
        ) : petitions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DCE4EC] p-12 text-center text-xs text-[#718096]">
            No published petitions found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {petitions.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#DCE4EC] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                {p.featured_image_url && (
                  <Link to={`/petitions/${p.slug || p.id}`} className="block h-44 bg-[#EDF2F7] overflow-hidden">
                    <img
                      src={p.featured_image_url}
                      alt={p.title}
                      className="w-full h-full object-cover hover:scale-[1.02] transition duration-300"
                    />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF9E6] text-[#C9971A] border border-[#FAD465]">
                        {p.category}
                      </span>
                      <span className="text-[11px] font-semibold text-[#718096]">
                        Ref: {p.reference_number}
                      </span>
                    </div>

                    <Link to={`/petitions/${p.slug || p.id}`}>
                      <h2 className="text-base font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52] hover:text-[#174A78] transition leading-snug">
                        {p.title}
                      </h2>
                    </Link>

                    <p className="text-xs text-[#34516D] mt-2 line-clamp-3 leading-relaxed">
                      {p.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DBE5EE] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#718096]">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <FileText size={13} className="text-[#06294D]" />
                        {p.total_pages || 0} Pages
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare size={13} className="text-[#06294D]" />
                        {p.replies_count} {p.replies_count === 1 ? 'Reply' : 'Replies'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={13} />
                        {p.views_count || 0}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleShare(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DCE4EC] text-[#0B2F52] font-semibold hover:bg-[#EDF2F7] cursor-pointer"
                      >
                        {copiedId === p.id ? <Check size={12} className="text-emerald-600" /> : <Share2 size={12} />}
                        <span>{copiedId === p.id ? 'Copied' : `${p.shares_count || 0} Shares`}</span>
                      </button>

                      <Link
                        to={`/petitions/${p.slug || p.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#06294D] text-[#FAD465] font-bold hover:bg-[#123F68] transition"
                      >
                        <span>View Petition</span>
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
