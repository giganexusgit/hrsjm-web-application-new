import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Image as ImageIcon,
  FileText,
  Download,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
  UploadCloud,
} from 'lucide-react';
import { petitionsService } from '../services/petitionsService';
import {
  PETITION_CATEGORIES,
  type PetitionDocument,
  type PetitionDocumentKind,
  type PetitionItem,
  type PetitionStatus,
} from '../types/petitions.types';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

async function detectPdfPageCount(file: File): Promise<number> {
  try {
    const buffer = await file.arrayBuffer();
    const text = new TextDecoder('latin1').decode(buffer);
    const pageMatches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    if (pageMatches && pageMatches.length > 0) {
      return pageMatches.length;
    }
    const countMatches = [...text.matchAll(/\/Count\s+(\d+)/g)];
    if (countMatches.length > 0) {
      const counts = countMatches
        .map((m) => parseInt(m[1], 10))
        .filter((n) => !isNaN(n) && n > 0);
      if (counts.length > 0) return Math.max(...counts);
    }
  } catch {
    // Fallback if PDF parsing fails
  }
  return 0;
}

export const AdminPetitionFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Petition fields matching Add Petition design
  const [title, setTitle] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [category, setCategory] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [status, setStatus] = useState<PetitionStatus>('DRAFT');
  const [slug, setSlug] = useState<string | null>(null);

  // File upload inputs matching the 3 dashed dropzones
  const [heroPhotoFile, setHeroPhotoFile] = useState<File | null>(null);
  const [petitionLettersFile, setPetitionLettersFile] = useState<File | null>(null);
  const [petitionLettersPages, setPetitionLettersPages] = useState<number>(0);
  const [replyProofFile, setReplyProofFile] = useState<File | null>(null);
  const [relatedImageSlots, setRelatedImageSlots] = useState<
    Array<{ file: File | null; title: string }>
  >([
    { file: null, title: '' },
    { file: null, title: '' },
    { file: null, title: '' },
  ]);

  // Existing documents (in Edit mode)
  const [documents, setDocuments] = useState<PetitionDocument[]>([]);
  const [newDocFile, setNewDocFile] = useState<File | null>(null);
  const [newDocKind, setNewDocKind] = useState<PetitionDocumentKind>('OFFICIAL_LETTER');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocPublic, setNewDocPublic] = useState(true);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const hydrateFromPetition = (p: PetitionItem) => {
    setTitle(p.title);
    setReferenceNumber(p.reference_number);
    setCategory(p.category);
    setIncidentDate(p.incident_date ? p.incident_date.slice(0, 10) : '');
    setDescription(p.description);
    setContent(p.content || '');
    setFeaturedImageUrl(p.featured_image_url || '');
    setStatus(p.status);
    setSlug(p.slug || null);
    setDocuments(p.documents || []);
  };

  useEffect(() => {
    let active = true;
    if (isEdit && id) {
      petitionsService
        .getAdminById(id)
        .then((data) => {
          if (active) hydrateFromPetition(data);
        })
        .catch((err: any) => {
          if (active) setError(err?.message || 'Failed to load petition.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      petitionsService
        .getNextReference()
        .then((res) => {
          if (active) setReferenceNumber(res.reference_number);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleHeroPhotoSelect = (file: File | null) => {
    if (!file) {
      setHeroPhotoFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Hero Photo must be 10 MB or smaller.');
      return;
    }
    setError(null);
    setHeroPhotoFile(file);
  };

  const handlePetitionLettersSelect = async (file: File | null) => {
    if (!file) {
      setPetitionLettersFile(null);
      setPetitionLettersPages(0);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Official Petition Letters PDF must be 10 MB or smaller.');
      return;
    }
    const pages = await detectPdfPageCount(file);
    if (pages > 0 && (pages < 2 || pages > 4)) {
      setError(`Official Petition Letters PDF must be 2 to 4 pages (detected ${pages} ${pages === 1 ? 'page' : 'pages'}).`);
      setPetitionLettersFile(null);
      setPetitionLettersPages(0);
      return;
    }
    setError(null);
    setPetitionLettersFile(file);
    setPetitionLettersPages(pages > 0 ? pages : 2);
  };

  const handleReplyProofSelect = (file: File | null) => {
    if (!file) {
      setReplyProofFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Department Reply Proof must be 10 MB or smaller.');
      return;
    }
    setError(null);
    setReplyProofFile(file);
  };

  const handleSave = async (targetStatus: PetitionStatus) => {
    if (submittingRef.current || saving) return;

    if (!title.trim()) {
      setError('Petition Title is required.');
      return;
    }
    if (!category.trim()) {
      setError('Please select a Category.');
      return;
    }
    if (!incidentDate) {
      setError('Incident Date is required.');
      return;
    }
    if (!description.trim()) {
      setError('Incident Summary is required.');
      return;
    }
    const hasExistingOfficialLetters = documents.some(
      (d) => d.document_kind === 'OFFICIAL_LETTER' || d.document_kind === 'SUBMITTED_PETITION',
    );
    if (targetStatus === 'PUBLISHED') {
      if (!heroPhotoFile && !featuredImageUrl) {
        setError('Hero Photo is required to publish a petition.');
        return;
      }
      if (!petitionLettersFile && !hasExistingOfficialLetters) {
        setError('Official Petition Letters (PDF) is required to publish a petition.');
        return;
      }
    }

    submittingRef.current = true;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const payload = {
        title: title.trim(),
        reference_number: referenceNumber.trim() || undefined,
        category: category.trim(),
        incident_date: incidentDate || undefined,
        description: description.trim(),
        content: content.trim() || undefined,
        featured_image_url: featuredImageUrl.trim() || undefined,
        status: targetStatus,
        pages_count: petitionLettersFile ? (petitionLettersPages || 2) : undefined,
      };

      const saved =
        isEdit && id
          ? await petitionsService.update(id, payload)
          : await petitionsService.create(payload);

      if (heroPhotoFile) {
        await petitionsService.uploadDocument(saved.id, heroPhotoFile, {
          document_kind: 'FEATURED_IMAGE',
          title: 'Hero Photo',
          page_count: 1,
          is_public: true,
        });
        setHeroPhotoFile(null);
      }

      if (petitionLettersFile) {
        await petitionsService.uploadDocument(saved.id, petitionLettersFile, {
          document_kind: 'OFFICIAL_LETTER',
          title: `Official Petition Letters (${saved.reference_number})`,
          page_count: petitionLettersPages || 2,
          is_public: true,
        });
        setPetitionLettersFile(null);
        setPetitionLettersPages(0);
      }

      if (replyProofFile) {
        await petitionsService.uploadDocument(saved.id, replyProofFile, {
          document_kind: 'DEPARTMENT_REPLY',
          title: `Department Reply Proof (${saved.reference_number})`,
          page_count: 1,
          is_public: true,
        });
        setReplyProofFile(null);
      }

      for (let i = 0; i < relatedImageSlots.length; i++) {
        const slot = relatedImageSlots[i];
        if (slot.file) {
          await petitionsService.uploadDocument(saved.id, slot.file, {
            document_kind: 'RELATED_IMAGE',
            title: slot.title.trim() || `Related Evidence Image ${i + 1}`,
            page_count: 1,
            is_public: true,
          });
        }
      }
      setRelatedImageSlots([
        { file: null, title: '' },
        { file: null, title: '' },
        { file: null, title: '' },
      ]);

      const refreshed = await petitionsService.getAdminById(saved.id);
      hydrateFromPetition(refreshed);
      setSuccessMsg(
        targetStatus === 'PUBLISHED'
          ? 'Petition published and saved successfully.'
          : 'Petition saved as draft.',
      );

      if (!isEdit) {
        navigate(`/admin/petitions/${saved.id}/edit`, { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save petition.');
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const handleUploadExtraDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newDocFile) {
      setError('Select a file to attach.');
      return;
    }

    setUploadingDoc(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await petitionsService.uploadDocument(id, newDocFile, {
        document_kind: newDocKind,
        title: newDocTitle.trim() || newDocFile.name,
        page_count: 1,
        is_public: newDocPublic,
      });
      const refreshed = await petitionsService.getAdminById(id);
      hydrateFromPetition(refreshed);
      setNewDocFile(null);
      setNewDocTitle('');
      setSuccessMsg('Document uploaded and attached.');
    } catch (err: any) {
      setError(err?.message || 'Document upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleReplaceDocument = async (doc: PetitionDocument, file: File) => {
    if (!id) return;
    setError(null);
    try {
      await petitionsService.replaceDocument(id, doc.id, file, {
        document_kind: doc.document_kind,
        title: doc.title,
        page_count: doc.page_count,
        is_public: doc.is_public,
      });
      const refreshed = await petitionsService.getAdminById(id);
      hydrateFromPetition(refreshed);
      setSuccessMsg(`Replaced "${doc.title}".`);
    } catch (err: any) {
      setError(err?.message || 'Failed to replace document.');
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!id) return;
    setError(null);
    try {
      await petitionsService.deleteDocument(id, docId);
      const refreshed = await petitionsService.getAdminById(id);
      hydrateFromPetition(refreshed);
      setSuccessMsg('Document deleted.');
    } catch (err: any) {
      setError(err?.message || 'Failed to delete document.');
    }
  };

  const handleDeletePetition = async () => {
    if (!id) return;
    setDeleting(true);
    setError(null);
    try {
      await petitionsService.remove(id);
      navigate('/admin/petitions', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Failed to delete petition.');
      setDeleteConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center text-xs text-[#718096] gap-2">
        <Loader2 size={18} className="animate-spin text-[#06294D]" />
        <span>Loading petition...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Header Row matching screenshot */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52]">
            {isEdit ? 'Edit Petition' : 'Add Petition'}
          </h1>
          <p className="text-xs text-[#718096] mt-0.5">
            {isEdit
              ? `Update petition details and attached documents (Ref: ${referenceNumber})`
              : 'Fill required fields to launch a new petition'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isEdit && status === 'PUBLISHED' && (
            <a
              href={`/petitions/${slug || id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold transition"
            >
              <Eye size={14} />
              <span>View Live</span>
            </a>
          )}
          {isEdit && (
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Delete Petition</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/admin/petitions')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          {(error.toLowerCase().includes('token') ||
            error.toLowerCase().includes('unauthorized') ||
            error.toLowerCase().includes('sign in')) && (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-3 py-1 rounded-lg bg-[#06294D] text-[#FAD465] font-bold shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Form Card */}
      <div className="bg-white rounded-2xl border border-[#DCE4EC] p-6 shadow-xs space-y-5">
        {/* Petition Title */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Petition Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complaint Seeking Strict Legal Action — Sheezan Case (Balaghat, MP)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#06294D]"
          />
        </div>

        {/* Category & Incident Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs font-medium text-[#0B2F52] bg-white focus:outline-none focus:border-[#06294D] cursor-pointer"
            >
              <option value="">Select Category</option>
              {PETITION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="text-[11px] text-[#718096] mt-1.5">
              Mob Violence, Tribal Rights, Women&apos;s Rights, Civil Rights
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
              Incident Date <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Calendar
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#718096] pointer-events-none"
              />
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] bg-white focus:outline-none focus:border-[#06294D]"
              />
            </div>
          </div>
        </div>

        {/* Reference Number (commented out per request) & Publication Status */}
        <div className="grid grid-cols-1 gap-4">
          {/* <div>
            <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
              Petition Reference Number
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Auto-generated e.g. 471-HRSJM-DEC-2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] focus:outline-none focus:border-[#06294D]"
            />
          </div> */}

          <div>
            <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
              Publication Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PetitionStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs font-medium text-[#0B2F52] bg-white focus:outline-none focus:border-[#06294D] cursor-pointer"
            >
              <option value="DRAFT">Draft (Hidden from Public)</option>
              <option value="PUBLISHED">Published (Active on Website)</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>

        {/* Hero Photo Dropzone */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Hero Photo <span className="text-rose-500">*</span>
          </label>
          <label className="flex flex-col items-center justify-center px-4 py-5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF7F0]/40 hover:bg-[#FAF7F0] transition cursor-pointer text-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#34516D]">
              <ImageIcon size={16} className="text-[#718096]" />
              <span>
                {heroPhotoFile
                  ? heroPhotoFile.name
                  : featuredImageUrl
                  ? 'Hero photo uploaded (click to replace JPG, PNG)'
                  : 'Upload incident / community photo (JPG, PNG)'}
              </span>
            </div>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => handleHeroPhotoSelect(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {/* Incident Summary */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Incident Summary <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write a brief description of the incident, date, location, and action taken..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#06294D]"
          />
        </div>

        {/* Detailed Petition Content (Optional) */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Detailed Petition Content (Optional)
          </label>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Full legal submissions, prayers, and authorities addressed..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4EC] text-xs text-[#0B2F52] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#06294D]"
          />
        </div>

        {/* Official Petition Letters (2-4 Pages) */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Official Petition Letters (2–4 Pages) <span className="text-rose-500">*</span>
          </label>
          <label className="flex flex-col items-center justify-center px-4 py-6 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF7F0]/40 hover:bg-[#FAF7F0] transition cursor-pointer text-center">
            <span className="text-xs font-semibold text-[#34516D]">
              {petitionLettersFile
                ? petitionLettersFile.name
                : 'Upload 2 to 4 page petition letters / representation'}
            </span>
            <span className="text-[11px] text-[#718096] mt-0.5">(PDF, max 10MB)</span>
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                void handlePetitionLettersSelect(e.target.files?.[0] || null);
              }}
            />
          </label>
        </div>

        {/* Department Reply Proof (Optional) */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Department Reply Proof (Optional)
          </label>
          <label className="flex flex-col items-center justify-center px-4 py-5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF7F0]/40 hover:bg-[#FAF7F0] transition cursor-pointer text-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#34516D]">
              <ImageIcon size={16} className="text-[#718096]" />
              <span>
                {replyProofFile
                  ? replyProofFile.name
                  : 'Upload official response / registration screenshot'}
              </span>
            </div>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
              className="hidden"
              onChange={(e) => handleReplyProofSelect(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {/* Related Evidence & Case Images (Up to 3, Optional) */}
        <div>
          <label className="block text-xs font-bold text-[#0B2F52] mb-1.5">
            Related Evidence &amp; Case Images (Up to 3, Optional)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {relatedImageSlots.map((slot, idx) => {
              const existingRelated = documents.filter((d) => d.document_kind === 'RELATED_IMAGE')[idx];
              const previewSrc = slot.file
                ? URL.createObjectURL(slot.file)
                : existingRelated
                ? `/api/v1${existingRelated.storage_path.startsWith('/') ? '' : '/'}${existingRelated.storage_path}`
                : null;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF7F0]/40 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#0B2F52]">
                      Related Image {idx + 1}
                    </span>
                    {existingRelated && !slot.file && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDocument(existingRelated.id)}
                        className="text-[10.5px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {previewSrc && (
                    <img
                      src={previewSrc}
                      alt={existingRelated?.title || `Related Image ${idx + 1}`}
                      className="w-full h-24 object-cover rounded-lg border border-[#DCE4EC]"
                    />
                  )}
                  <label className="block cursor-pointer rounded-lg border border-[#DCE4EC] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#34516D] hover:bg-[#EDF2F7] text-center truncate">
                    {slot.file
                      ? slot.file.name
                      : existingRelated
                      ? existingRelated.original_file_name
                      : 'Choose JPG / PNG / WEBP'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setRelatedImageSlots((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, file: f } : item))
                        );
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={slot.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRelatedImageSlots((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                      );
                    }}
                    placeholder={existingRelated?.title || `Caption ${idx + 1} (optional)`}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE4EC] bg-white text-[11px] text-[#0B2F52]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/admin/petitions')}
            className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('DRAFT')}
            className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-[#FAF7F0] hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('PUBLISHED')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#FAD465] hover:bg-[#E9B82E] active:bg-[#C9971A] text-[#011F39] text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            <span>{isEdit ? 'Save & Publish' : 'Publish Petition'}</span>
          </button>
        </div>
      </div>

      {/* Attached Documents Management (shown in Edit mode) */}
      {isEdit && id && (
        <div className="bg-white rounded-2xl border border-[#DCE4EC] p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold font-['Playfair_Display',Georgia,serif] text-[#0B2F52]">
            Manage Attached Documents ({documents.length})
          </h2>

          <form
            onSubmit={handleUploadExtraDoc}
            className="bg-[#FAF7F0] border border-[#DCE4EC] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-[#34516D] mb-1">Type</label>
              <select
                value={newDocKind}
                onChange={(e) => setNewDocKind(e.target.value as PetitionDocumentKind)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52]"
              >
                <option value="OFFICIAL_LETTER">Official Letter</option>
                <option value="SUBMITTED_PETITION">Submitted Petition</option>
                <option value="DEPARTMENT_REPLY">Department Reply</option>
                <option value="SUPPORTING_DOC">Supporting Doc</option>
                <option value="RELATED_IMAGE">Related Image (Max 3)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#34516D] mb-1">Title</label>
              <input
                type="text"
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                placeholder="Document title"
                className="w-full px-2.5 py-2 rounded-lg border border-[#DCE4EC] bg-white text-xs text-[#0B2F52]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#34516D] mb-1">File</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                onChange={(e) => setNewDocFile(e.target.files?.[0] || null)}
                className="w-full text-[11px] text-[#34516D]"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1 text-[11px] text-[#34516D]">
                <input
                  type="checkbox"
                  checked={newDocPublic}
                  onChange={(e) => setNewDocPublic(e.target.checked)}
                />
                <span>Public</span>
              </label>
              <button
                type="submit"
                disabled={uploadingDoc}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#06294D] text-[#FAD465] text-xs font-bold cursor-pointer"
              >
                <UploadCloud size={13} />
                <span>{uploadingDoc ? '...' : 'Attach'}</span>
              </button>
            </div>
          </form>

          {documents.length > 0 && (
            <div className="divide-y divide-[#DBE5EE] border border-[#DCE4EC] rounded-xl">
              {documents.map((doc) => (
                <div key={doc.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText size={16} className="text-[#06294D] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0B2F52] truncate">{doc.title}</div>
                      <div className="text-[11px] text-[#718096]">
                        {doc.document_kind} • {doc.page_count} Pages • {doc.original_file_name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        petitionsService.downloadDocumentWithAuth(doc.id, doc.original_file_name)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] hover:bg-[#EDF2F7] cursor-pointer"
                    >
                      <Download size={12} />
                      <span>Download</span>
                    </button>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DCE4EC] text-xs font-semibold text-[#0B2F52] hover:bg-[#EDF2F7] cursor-pointer">
                      <RefreshCw size={12} />
                      <span>Replace</span>
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleReplaceDocument(doc, f);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Petition Confirmation Modal */}
      {deleteConfirmOpen && (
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
                  <span className="font-semibold text-[#0B2F52]">{title}</span> (Ref:{' '}
                  {referenceNumber})? This action will remove it from the admin portal and public website.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#DCE4EC] bg-white hover:bg-[#EDF2F7] text-[#0B2F52] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeletePetition}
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
