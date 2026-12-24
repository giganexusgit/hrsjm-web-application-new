import React, { useState, useEffect } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { petitionsService } from '../services/petitionsService';
import type {
  PetitionDocument,
  PetitionDocumentKind,
  PetitionItem,
} from '../types/petitions.types';

interface UploadReplyModalProps {
  petition: PetitionItem | null;
  onClose: () => void;
  onUpdated: () => void;
}

const KIND_LABELS: Record<PetitionDocumentKind, string> = {
  DEPARTMENT_REPLY: 'Department Reply',
  OFFICIAL_LETTER: 'Official Letter',
  SUBMITTED_PETITION: 'Submitted Petition PDF',
  SUPPORTING_DOC: 'Supporting Document',
  FEATURED_IMAGE: 'Featured Image',
  RELATED_IMAGE: 'Related Image',
};

export const UploadReplyModal: React.FC<UploadReplyModalProps> = ({
  petition,
  onClose,
  onUpdated,
}) => {
  const [detail, setDetail] = useState<PetitionItem | null>(petition);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const [docKind, setDocKind] = useState<PetitionDocumentKind>('DEPARTMENT_REPLY');
  const [title, setTitle] = useState('');
  const [pageCount, setPageCount] = useState('1');
  const [replyAuthority, setReplyAuthority] = useState('');
  const [replyReference, setReplyReference] = useState('');
  const [replyDate, setReplyDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!petition) return;
    let active = true;
    petitionsService
      .getAdminById(petition.id)
      .then((res) => {
        if (active) {
          setError(null);
          setSuccessMsg(null);
          setDetail(res);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDocs(false);
      });
    return () => {
      active = false;
    };
  }, [petition]);

  if (!petition) return null;

  const docs: PetitionDocument[] = detail?.documents || [];

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, image, or Word document to upload.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      await petitionsService.uploadDocument(petition.id, file, {
        document_kind: docKind,
        title: title.trim() || file.name,
        page_count: Math.max(1, parseInt(pageCount, 10) || 1),
        is_public: isPublic,
        reply_authority: replyAuthority.trim() || undefined,
        reply_reference: replyReference.trim() || undefined,
        reply_date: replyDate || undefined,
        notes: notes.trim() || undefined,
      });

      const refreshed = await petitionsService.getAdminById(petition.id);
      setDetail(refreshed);
      setFile(null);
      setTitle('');
      setReplyAuthority('');
      setReplyReference('');
      setReplyDate('');
      setNotes('');
      setSuccessMsg('Document uploaded and linked to petition.');
      onUpdated();
    } catch (err: any) {
      setError(err?.message || 'Failed to upload document.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    setError(null);
    try {
      await petitionsService.deleteDocument(petition.id, docId);
      const refreshed = await petitionsService.getAdminById(petition.id);
      setDetail(refreshed);
      onUpdated();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete document.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#011F39]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DCE4EC] max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DBE5EE] flex items-start justify-between gap-4 bg-[#FAF7F0]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C9971A]">
              Ref: {petition.reference_number}
            </div>
            <h2 className="text-lg font-bold text-[#0B2F52] font-['Playfair_Display',Georgia,serif] leading-snug">
              Documents & Department Replies
            </h2>
            <p className="text-xs text-[#718096] line-clamp-1 mt-0.5">{petition.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#0B2F52] hover:bg-[#EDF2F7] cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Upload Form */}
          <form onSubmit={handleUpload} className="space-y-4 bg-[#FAF7F0]/70 border border-[#DCE4EC] rounded-xl p-4">
            <div className="text-xs font-bold text-[#0B2F52] uppercase tracking-wider">
              Upload New Document / Reply
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#34516D] mb-1">
                  Document Type
                </label>
                <select
                  value={docKind}
                  onChange={(e) => setDocKind(e.target.value as PetitionDocumentKind)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                >
                  <option value="DEPARTMENT_REPLY">Department Reply</option>
                  <option value="OFFICIAL_LETTER">Official Letter</option>
                  <option value="SUBMITTED_PETITION">Submitted Petition PDF</option>
                  <option value="SUPPORTING_DOC">Supporting Document</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#34516D] mb-1">
                  Document Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. NHRC Action Taken Report"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                />
              </div>
            </div>

            {docKind === 'DEPARTMENT_REPLY' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#34516D] mb-1">
                    Authority / Department
                  </label>
                  <input
                    type="text"
                    value={replyAuthority}
                    onChange={(e) => setReplyAuthority(e.target.value)}
                    placeholder="e.g. NHRC / District Magistrate"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#34516D] mb-1">
                    Reply Reference No.
                  </label>
                  <input
                    type="text"
                    value={replyReference}
                    onChange={(e) => setReplyReference(e.target.value)}
                    placeholder="e.g. NHRC/2026/8841"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#34516D] mb-1">
                    Reply Date
                  </label>
                  <input
                    type="date"
                    value={replyDate}
                    onChange={(e) => setReplyDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#34516D] mb-1">
                  Select File (PDF, Image, DOC/DOCX — max 10 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[#34516D] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#06294D] file:text-[#FAD465] hover:file:bg-[#123F68] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#34516D] mb-1">
                  Pages Count
                </label>
                <input
                  type="number"
                  min={1}
                  value={pageCount}
                  onChange={(e) => setPageCount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#34516D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded border-[#DCE4EC]"
                />
                <span>Publicly visible when petition is published</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAD465] hover:bg-[#E9B82E] text-[#011F39] text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                <span>{submitting ? 'Uploading...' : 'Upload Document'}</span>
              </button>
            </div>
          </form>

          {/* Existing Documents List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-[#0B2F52] uppercase tracking-wider">
                Attached Documents ({docs.length})
              </h3>
              {loadingDocs && <Loader2 size={14} className="animate-spin text-[#718096]" />}
            </div>

            {docs.length === 0 ? (
              <div className="text-xs text-[#718096] py-6 text-center border border-dashed border-[#DCE4EC] rounded-xl">
                No letters or department replies attached yet.
              </div>
            ) : (
              <div className="divide-y divide-[#DBE5EE] border border-[#DCE4EC] rounded-xl bg-white">
                {docs.map((doc) => (
                  <div key={doc.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileText size={16} className="text-[#06294D] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0B2F52] truncate">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-[#718096] flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-[#EDF2F7] text-[#06294D] font-semibold text-[10px]">
                            {KIND_LABELS[doc.document_kind] || doc.document_kind}
                          </span>
                          <span>{doc.page_count} {doc.page_count === 1 ? 'Page' : 'Pages'}</span>
                          <span>• {(doc.file_size / 1024).toFixed(1)} KB</span>
                          <span>• {doc.is_public ? 'Public' : 'Admin Only'}</span>
                          {doc.reply_authority && <span>• {doc.reply_authority}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          petitionsService.downloadDocumentWithAuth(doc.id, doc.original_file_name)
                        }
                        className="p-1.5 rounded-lg border border-[#DCE4EC] text-[#06294D] hover:bg-[#EDF2F7] cursor-pointer"
                        title="Download document"
                      >
                        <Download size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 rounded-lg border border-[#DCE4EC] text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
