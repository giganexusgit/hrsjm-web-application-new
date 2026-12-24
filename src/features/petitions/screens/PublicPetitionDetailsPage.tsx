import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  FileText,
  Download,
  Share2,
  Eye,
  Check,
  MessageSquare,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { HrsjmLogo } from '../../../components/common/HrsjmLogo';
import { petitionsService } from '../services/petitionsService';
import type { PetitionDocument, PetitionItem } from '../types/petitions.types';

export const PublicPetitionDetailsPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();

  const [petition, setPetition] = useState<PetitionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!idOrSlug) return;
    let active = true;

    petitionsService
      .getPublicByIdOrSlug(idOrSlug)
      .then((data) => {
        if (!active) return;
        setError(null);
        setPetition(data);
        petitionsService.trackView(idOrSlug).then((v) => {
          if (active) {
            setPetition((prev) => (prev ? { ...prev, views_count: v.views_count } : prev));
          }
        }).catch(() => {});
      })
      .catch((err: any) => {
        if (active) {
          setError(err?.message || 'This petition is not publicly available.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idOrSlug]);

  const handleShare = async () => {
    if (!petition || !idOrSlug) return;
    const url = `https://hrsjm.org/petitions/${petition.slug || idOrSlug}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: petition.title,
          text: petition.description,
          url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      const updated = await petitionsService.trackShare(idOrSlug);
      setPetition((prev) => (prev ? { ...prev, shares_count: updated.shares_count } : prev));
    } catch {
      // Ignore user cancellation
    }
  };

  const docs: PetitionDocument[] = petition?.documents || [];
  const lettersAndPetitionDocs = docs.filter(
    (d) =>
      d.document_kind === 'OFFICIAL_LETTER' ||
      d.document_kind === 'SUBMITTED_PETITION' ||
      d.document_kind === 'SUPPORTING_DOC',
  );
  const replies = docs.filter((d) => d.document_kind === 'DEPARTMENT_REPLY');

  return (
    <div className="min-h-screen bg-[#FAF7F0] flex flex-col font-['Inter',sans-serif]">
      <header className="bg-[#011F39] text-white border-b border-[#123F68] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/petitions" className="flex items-center gap-3">
            <HrsjmLogo size="sm" variant="light" showWordmark={false} />
            <div>
              <div className="text-sm font-bold font-['Playfair_Display',Georgia,serif] text-white">
                HRSJM
              </div>
              <div className="text-[10px] font-bold tracking-wider text-[#FAD465] uppercase">
                Public Petitions & Advocacy
              </div>
            </div>
          </Link>
          <Link
            to="/petitions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAD465] hover:underline"
          >
            <ChevronLeft size={15} />
            <span>All Petitions</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-xs text-[#718096] gap-2">
            <Loader2 size={18} className="animate-spin text-[#06294D]" />
            <span>Loading petition dossier...</span>
          </div>
        ) : error || !petition ? (
          <div className="bg-white rounded-2xl border border-[#DCE4EC] p-10 text-center space-y-3">
            <AlertCircle size={28} className="mx-auto text-rose-500" />
            <h1 className="text-lg font-bold text-[#0B2F52]">Petition Not Found</h1>
            <p className="text-xs text-[#718096]">
              {error || 'This petition may be a draft or has been removed.'}
            </p>
            <Link
              to="/petitions"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#06294D] text-[#FAD465] text-xs font-bold"
            >
              Browse Published Petitions
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Petition Header Card */}
            <div className="bg-white rounded-2xl border border-[#DCE4EC] p-6 md:p-8 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FFF9E6] text-[#C9971A] border border-[#FAD465]">
                    {petition.category}
                  </span>
                  <span className="text-xs font-semibold text-[#718096]">
                    Ref: {petition.reference_number}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-xs text-[#718096]">
                    <Eye size={14} />
                    {petition.views_count || 0} Views
                  </span>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FAD465] hover:bg-[#E9B82E] text-[#011F39] text-xs font-bold shadow-xs cursor-pointer"
                  >
                    {copied ? <Check size={14} /> : <Share2 size={14} />}
                    <span>
                      {copied ? 'Link Copied!' : `Share (${petition.shares_count || 0})`}
                    </span>
                  </button>
                </div>
              </div>

              <h1 className="text-2xl md:text-3xl font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52] leading-snug">
                {petition.title}
              </h1>

              <p className="text-sm text-[#34516D] leading-relaxed">{petition.description}</p>

              {petition.featured_image_url && (
                <img
                  src={petition.featured_image_url}
                  alt={petition.title}
                  className="w-full max-h-96 object-cover rounded-xl border border-[#DCE4EC]"
                />
              )}

              {petition.content && (
                <div className="pt-4 border-t border-[#DBE5EE] text-sm text-[#34516D] whitespace-pre-line leading-relaxed">
                  {petition.content}
                </div>
              )}
            </div>

            {/* Official Letters & Submitted Petition PDFs */}
            <div className="bg-white rounded-2xl border border-[#DCE4EC] p-6 shadow-xs space-y-4">
              <h2 className="text-lg font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52] flex items-center gap-2">
                <FileText size={18} className="text-[#06294D]" />
                <span>Official Letters & Petition Documents ({lettersAndPetitionDocs.length})</span>
              </h2>

              {lettersAndPetitionDocs.length === 0 ? (
                <div className="text-xs text-[#718096]">
                  No public submission documents attached yet.
                </div>
              ) : (
                <div className="divide-y divide-[#DBE5EE] border border-[#DCE4EC] rounded-xl">
                  {lettersAndPetitionDocs.map((doc) => (
                    <div key={doc.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#0B2F52]">{doc.title}</div>
                        <div className="text-[11px] text-[#718096]">
                          {doc.page_count} Pages • {(doc.file_size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <a
                        href={petitionsService.getDocumentDownloadUrl(doc.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#06294D] text-[#FAD465] text-xs font-bold hover:bg-[#123F68]"
                      >
                        <Download size={13} />
                        <span>Download</span>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Department Replies */}
            <div className="bg-white rounded-2xl border border-[#DCE4EC] p-6 shadow-xs space-y-4">
              <h2 className="text-lg font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52] flex items-center gap-2">
                <MessageSquare size={18} className="text-[#06294D]" />
                <span>Official Department Replies ({replies.length})</span>
              </h2>

              {replies.length === 0 ? (
                <div className="text-xs text-[#718096]">
                  Awaiting official response from concerned authorities.
                </div>
              ) : (
                <div className="divide-y divide-[#DBE5EE] border border-[#DCE4EC] rounded-xl">
                  {replies.map((doc) => (
                    <div key={doc.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#0B2F52]">{doc.title}</div>
                        <div className="text-[11px] text-[#718096]">
                          {doc.reply_authority ? `${doc.reply_authority} • ` : ''}
                          {doc.reply_reference ? `Ref: ${doc.reply_reference} • ` : ''}
                          {doc.page_count} Pages
                        </div>
                      </div>
                      <a
                        href={petitionsService.getDocumentDownloadUrl(doc.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAD465] text-[#011F39] text-xs font-bold hover:bg-[#E9B82E]"
                      >
                        <Download size={13} />
                        <span>View Reply</span>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
