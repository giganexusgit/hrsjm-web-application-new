import React, { useState } from 'react';
import {
  FileText,
  Upload,
  AlertCircle,
  Lock,
  Eye,
  X,
  CheckCircle2,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import type { MembershipPostData } from '../../data/membershipCategoriesData';
import type { Step1FormData } from './MembershipStep1';
import type { Step2FormData } from './MembershipStep2';

export interface DocumentState {
  photoProof?: File | null;
  photoProofName?: string;
  signatureProof?: File | null;
  signatureProofName?: string;
  identityProof?: File | null;
  identityProofName?: string;
  qualificationProof?: File | null;
  qualificationProofName?: string;
  urls?: Record<string, string>;
}

export interface Step3SubmitPayload {
  documents: DocumentState;
}

interface MembershipStep3Props {
  selectedPost: MembershipPostData;
  step1Data: Step1FormData;
  step2Data: Step2FormData;
  onSubmit: (payload: Step3SubmitPayload) => void;
  onBack: () => void;
  submitting: boolean;
}

type DocField = 'photoProof' | 'signatureProof' | 'identityProof' | 'qualificationProof';
type DocNameField = 'photoProofName' | 'signatureProofName' | 'identityProofName' | 'qualificationProofName';

interface SlotConfig {
  field: DocField;
  nameField: DocNameField;
  number: number;
  title: string;
  badge: string;
  hint: string;
  accept: string;
  imageOnly: boolean;
  maxBytes: number;
  maxLabel: string;
  privacyNote?: string;
}

const SLOTS: SlotConfig[] = [
  {
    field: 'photoProof',
    nameField: 'photoProofName',
    number: 1,
    title: 'Passport Size Photograph',
    badge: 'JPG / JPEG / PNG • Max 2 MB',
    hint: 'Upload a recent clear passport size colour photograph.',
    accept: '.jpg,.jpeg,.png',
    imageOnly: true,
    maxBytes: 2 * 1024 * 1024,
    maxLabel: '2 MB',
  },
  {
    field: 'signatureProof',
    nameField: 'signatureProofName',
    number: 2,
    title: 'Applicant Signature',
    badge: 'JPG / JPEG / PNG / PDF • Max 2 MB',
    hint: 'Clear signature on white paper or scanned signature PDF.',
    accept: '.jpg,.jpeg,.png,.pdf',
    imageOnly: false,
    maxBytes: 2 * 1024 * 1024,
    maxLabel: '2 MB',
  },
  {
    field: 'identityProof',
    nameField: 'identityProofName',
    number: 3,
    title: 'Full Aadhaar Card',
    badge: 'JPG / JPEG / PNG / PDF • Max 5 MB',
    hint: 'Complete Aadhaar document (front & back where applicable). Must be clearly readable.',
    accept: '.jpg,.jpeg,.png,.pdf',
    imageOnly: false,
    maxBytes: 5 * 1024 * 1024,
    maxLabel: '5 MB',
    privacyNote:
      'Masked Aadhaar or another legally accepted ID is preferred. Documents are encrypted and accessible only to authorized HRSJM administrators.',
  },
  {
    field: 'qualificationProof',
    nameField: 'qualificationProofName',
    number: 4,
    title: 'Education Proof',
    badge: 'JPG / JPEG / PNG / PDF • Max 5 MB',
    hint: 'Marksheet, Degree Certificate, School Certificate, or other valid education proof.',
    accept: '.jpg,.jpeg,.png,.pdf',
    imageOnly: false,
    maxBytes: 5 * 1024 * 1024,
    maxLabel: '5 MB',
  },
];

export const MembershipStep3: React.FC<MembershipStep3Props> = ({
  selectedPost,
  onSubmit,
  onBack,
  submitting,
}) => {
  const [documents, setDocuments] = useState<DocumentState>({
    photoProofName: undefined,
    signatureProofName: undefined,
    identityProofName: undefined,
    qualificationProofName: undefined,
  });

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeConduct, setAgreeConduct] = useState(false);
  const [agreeAccuracy, setAgreeAccuracy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<DocField, string>>>({});
  const [dragField, setDragField] = useState<DocField | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; uri: string; fileName: string } | null>(null);

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const processFile = (slot: SlotConfig, file: File) => {
    const isImageExt = /\.(jpg|jpeg|png)$/i.test(file.name);
    const isPdfExt = /\.pdf$/i.test(file.name);
    const isImageMime = file.type ? ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type.toLowerCase()) : isImageExt;
    const isPdfMime = file.type ? file.type.toLowerCase() === 'application/pdf' : isPdfExt;

    const validImage = isImageExt && isImageMime;
    const validPdf = isPdfExt && isPdfMime;

    if ((slot.imageOnly && !validImage) || (!slot.imageOnly && !validImage && !validPdf)) {
      const msg = slot.imageOnly
        ? 'Invalid format. Only JPG, JPEG, or PNG images are allowed.'
        : 'Invalid format. Only JPG, JPEG, PNG, or PDF files are allowed.';
      setFieldErrors(prev => ({ ...prev, [slot.field]: msg }));
      setErrorMsg(msg);
      return;
    }

    if (file.size > slot.maxBytes) {
      const msg = `File size must not exceed ${slot.maxLabel}.`;
      setFieldErrors(prev => ({ ...prev, [slot.field]: msg }));
      setErrorMsg(msg);
      return;
    }

    setErrorMsg(null);
    setFieldErrors(prev => {
      if (!prev[slot.field]) return prev;
      const next = { ...prev };
      delete next[slot.field];
      return next;
    });

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setDocuments(prev => ({
        ...prev,
        [slot.field]: file,
        [slot.nameField]: file.name,
        urls: {
          ...(prev.urls || {}),
          [slot.field]: dataUrl,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (slot: SlotConfig, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processFile(slot, file);
  };

  const handleRemove = (slot: SlotConfig) => {
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next[slot.field];
      return next;
    });
    setDocuments(prev => {
      const nextUrls = { ...(prev.urls || {}) };
      delete nextUrls[slot.field];
      return {
        ...prev,
        [slot.field]: null,
        [slot.nameField]: undefined,
        urls: nextUrls,
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missingErrors: Partial<Record<DocField, string>> = {};
    if (!documents.photoProof && !documents.urls?.photoProof) {
      missingErrors.photoProof = 'Please upload your Passport Size Photograph.';
    }
    if (!documents.signatureProof && !documents.urls?.signatureProof) {
      missingErrors.signatureProof = 'Please upload your Applicant Signature.';
    }
    if (!documents.identityProof && !documents.urls?.identityProof) {
      missingErrors.identityProof = 'Please upload your Full Aadhaar Card (Front & Back).';
    }
    if (!documents.qualificationProof && !documents.urls?.qualificationProof) {
      missingErrors.qualificationProof = 'Please upload your Education Proof.';
    }

    if (Object.keys(missingErrors).length > 0) {
      setFieldErrors(missingErrors);
      setErrorMsg('Please upload all 4 mandatory documents before submitting.');
      return;
    }

    setFieldErrors({});
    if (!agreeTerms || !agreeConduct || !agreeAccuracy) {
      setErrorMsg('Please accept all statutory declarations before submitting.');
      return;
    }
    setErrorMsg(null);
    onSubmit({ documents });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/90 shadow-xs space-y-6">
      {/* Step Header */}
      <div className="border-b border-slate-100 pb-4">
        <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">
          Step 3 of 3
        </span>
        <h2 className="text-xl font-black text-[#06294D]">Document Verification &amp; Membership Fee</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Upload all four mandatory verification documents and complete official appointment processing.
        </p>
      </div>

      {/* Selected Post Summary Box */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#06294D] to-[#011F39] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="text-[10px] uppercase font-bold text-[#FAD465] tracking-wider block">
            Selected Membership Designation
          </span>
          <h3 className="text-lg font-black text-white">{selectedPost.postName}</h3>
          <p className="text-xs text-slate-200 mt-0.5">
            Category: {selectedPost.categoryGroupLabel} • Validity: {selectedPost.validity}
          </p>
        </div>

        <div className="sm:text-right shrink-0 bg-white/10 p-3 rounded-xl border border-white/15">
          <span className="text-[10px] text-slate-300 block font-semibold">Total Payable Fee</span>
          <span className="text-2xl font-black text-[#FAD465]">{selectedPost.fee}</span>
          <span className="text-[10px] text-emerald-300 block font-medium">80G Tax Exemption Applicable</span>
        </div>
      </div>

      {/* Document Verification Cards (4 Mandatory) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold text-[#06294D] uppercase tracking-wider">
            Mandatory Verification Documents <span className="text-rose-600">*</span>
          </h4>
          <span className="text-[10.5px] text-rose-700 font-semibold">
            All 4 documents are required
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {SLOTS.map((slot) => {
            const fileObj = documents[slot.field] as File | null | undefined;
            const fileName = documents[slot.nameField];
            const previewUri = documents.urls?.[slot.field];
            const hasFile = Boolean(fileObj || previewUri);
            const isImagePreview = Boolean(previewUri?.startsWith('data:image/') || (fileName && /\.(jpg|jpeg|png)$/i.test(fileName)));
            const isDragging = dragField === slot.field;

            return (
              <div
                key={slot.field}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragField(slot.field);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  if (dragField === slot.field) setDragField(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragField(null);
                  const f = e.dataTransfer.files?.[0];
                  if (f) processFile(slot, f);
                }}
                className={`p-4 rounded-2xl border transition-colors ${
                  fieldErrors[slot.field]
                    ? 'border-rose-400 bg-rose-50/40'
                    : isDragging
                    ? 'border-amber-400 bg-amber-50/50'
                    : hasFile
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                      {slot.number}
                    </span>
                    <span className="text-xs font-bold text-[#06294D]">
                      {slot.title} <span className="text-rose-600">*</span>
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-bold shrink-0">
                    {slot.badge}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 mb-2 leading-snug">
                  {slot.hint}
                </p>

                {slot.privacyNote && (
                  <p className="text-[10.5px] text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 mb-2.5 flex items-start gap-1.5 leading-snug">
                    <Lock className="w-3 h-3 shrink-0 mt-0.5" />
                    <span>{slot.privacyNote}</span>
                  </p>
                )}

                {hasFile && (
                  <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-emerald-200 mb-2.5">
                    {isImagePreview && previewUri ? (
                      <img
                        src={previewUri}
                        alt={slot.title}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Uploaded</span>
                      </div>
                      <p className="text-[11px] font-semibold text-[#06294D] truncate">{fileName}</p>
                      {fileObj?.size ? (
                        <p className="text-[10px] text-slate-500">{formatSize(fileObj.size)}</p>
                      ) : null}
                    </div>
                  </div>
                )}

                {fieldErrors[slot.field] && (
                  <p className="text-[11px] text-rose-600 font-semibold mb-2 flex items-center gap-1" role="alert">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{fieldErrors[slot.field]}</span>
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-2xs">
                    {hasFile ? <RefreshCw className="w-3 h-3" /> : <Upload className="w-3 h-3" />}
                    <span>{hasFile ? 'Replace' : 'Browse File'}</span>
                    <input
                      type="file"
                      accept={slot.accept}
                      onChange={e => handleFileUpload(slot, e)}
                      className="hidden"
                    />
                  </label>
                  {previewUri && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: slot.title,
                          uri: previewUri,
                          fileName: fileName || slot.title,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-[11px] font-bold text-[#06294D] hover:bg-slate-100 cursor-pointer shadow-2xs"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>
                  )}
                  {hasFile && (
                    <button
                      type="button"
                      onClick={() => handleRemove(slot)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer shadow-2xs"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {previewDoc && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-xl w-full p-4 shadow-2xl space-y-3"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h4 className="text-sm font-bold text-[#06294D]">{previewDoc.title}</h4>
                  <p className="text-xs text-slate-500">{previewDoc.fileName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {previewDoc.uri.startsWith('data:application/pdf') || previewDoc.fileName.toLowerCase().endsWith('.pdf') ? (
                <iframe src={previewDoc.uri} title={previewDoc.title} className="w-full h-80 rounded-xl border border-slate-200" />
              ) : (
                <img src={previewDoc.uri} alt={previewDoc.title} className="max-h-80 mx-auto rounded-xl object-contain" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Statutory Declarations */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
        <h4 className="text-xs font-bold text-[#06294D] uppercase tracking-wider">
          Statutory Declarations &amp; Consents
        </h4>

        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={e => setAgreeTerms(e.target.checked)}
            className="w-4 h-4 rounded text-blue-700 mt-0.5"
          />
          <span className="leading-snug">
            I agree to abide by the Constitution, Bylaws, and Rules of the <strong>Human Rights and Social Justice Mission (HRSJM)</strong>.
          </span>
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
          <input
            type="checkbox"
            checked={agreeConduct}
            onChange={e => setAgreeConduct(e.target.checked)}
            className="w-4 h-4 rounded text-blue-700 mt-0.5"
          />
          <span className="leading-snug">
            I pledge to adhere to the official Member Code of Conduct, maintain ethical dignity, and never misuse organizational credentials.
          </span>
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
          <input
            type="checkbox"
            checked={agreeAccuracy}
            onChange={e => setAgreeAccuracy(e.target.checked)}
            className="w-4 h-4 rounded text-blue-700 mt-0.5"
          />
          <span className="leading-snug">
            I declare that all submitted personal details, ID numbers, and verification documents are genuine, authentic, and accurate.
          </span>
        </label>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
        >
          ← Back to Step 2
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 rounded-xl bg-[#FAD465] hover:bg-[#E9B82E] active:bg-[#D4A416] text-[#011F39] text-xs font-black shadow-md hover:shadow-lg transition-all active:scale-98 cursor-pointer flex items-center gap-2 disabled:opacity-50 border border-[#E9B82E]"
        >
          <Lock className="w-3.5 h-3.5 text-[#011F39]" />
          <span>{submitting ? 'Processing Payment...' : `Submit Application & Pay ${selectedPost.fee}`}</span>
        </button>
      </div>
    </form>
  );
};
