import React, { useState } from 'react';
import {
  FileText,
  Upload,
  AlertCircle,
  Lock,
  Eye,
  X,
} from 'lucide-react';
import type { MembershipPostData } from '../../data/membershipCategoriesData';
import type { Step1FormData } from './MembershipStep1';
import type { Step2FormData } from './MembershipStep2';

export interface DocumentState {
  photoProof?: File | null;
  photoProofName?: string;
  identityProof?: File | null;
  identityProofName?: string;
  signatureProof?: File | null;
  signatureProofName?: string;
  addressProof?: File | null;
  addressProofName?: string;
  paymentScreenshot?: File | null;
  paymentScreenshotName?: string;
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

export const MembershipStep3: React.FC<MembershipStep3Props> = ({
  selectedPost,
  onSubmit,
  onBack,
  submitting,
}) => {
  const [documents, setDocuments] = useState<DocumentState>({
    photoProofName: undefined,
    identityProofName: undefined,
    signatureProofName: undefined,
    addressProofName: undefined,
    paymentScreenshotName: undefined,
    qualificationProofName: undefined,
  });

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeConduct, setAgreeConduct] = useState(false);
  const [agreeAccuracy, setAgreeAccuracy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof DocumentState, string>>>({});
  const [previewDoc, setPreviewDoc] = useState<{ title: string; uri: string; fileName: string } | null>(null);

  const handleFileUpload = (
    field: keyof DocumentState,
    nameField: keyof DocumentState,
    e: React.ChangeEvent<HTMLInputElement>,
    imageOnly = false,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isImage = /\.(jpg|jpeg|png)$/i.test(file.name) || ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    if ((imageOnly && !isImage) || (!imageOnly && !isImage && !isPdf)) {
      const msg = imageOnly ? 'Only JPG or PNG images are supported for this document.' : 'Only PDF, JPG, or PNG files are supported.';
      setFieldErrors(prev => ({ ...prev, [field]: msg }));
      setErrorMsg(msg);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'File size must be 5MB or less.';
      setFieldErrors(prev => ({ ...prev, [field]: msg }));
      setErrorMsg(msg);
      return;
    }
    setErrorMsg(null);
    setFieldErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setDocuments(prev => ({
        ...prev,
        [field]: file,
        [nameField]: file.name,
        urls: {
          ...(prev.urls || {}),
          [field]: dataUrl,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missingErrors: Partial<Record<keyof DocumentState, string>> = {};
    if (!documents.photoProof && !documents.urls?.photoProof) {
      missingErrors.photoProof = 'Please upload your Recent Passport Size Photograph.';
    }
    if (!documents.identityProof && !documents.urls?.identityProof) {
      missingErrors.identityProof = 'Please upload your Full Aadhaar Card (Front & Back).';
    }
    if (!documents.signatureProof && !documents.urls?.signatureProof) {
      missingErrors.signatureProof = 'Please upload your Applicant Signature (Photo).';
    }
    if (!documents.addressProof && !documents.urls?.addressProof) {
      missingErrors.addressProof = 'Please upload your Current Electricity Bill (Address Proof).';
    }
    if (!documents.paymentScreenshot && !documents.urls?.paymentScreenshot) {
      missingErrors.paymentScreenshot = 'Please upload your Membership Fee Payment Screenshot.';
    }

    if (Object.keys(missingErrors).length > 0) {
      setFieldErrors(missingErrors);
      setErrorMsg('Please upload all 5 mandatory documents before submitting.');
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
          Upload required verification certificates and complete official appointment processing.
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

      {/* Document Verification Cards (All 5 Mandatory) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold text-[#06294D] uppercase tracking-wider">
            Mandatory Verification Documents <span className="text-rose-600">*</span>
          </h4>
          <span className="text-[10.5px] text-rose-700 font-semibold">
            All 5 documents are required (Max 5MB each)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              field: 'photoProof' as const,
              nameField: 'photoProofName' as const,
              title: '1. Recent Passport Size Photograph',
              badge: 'JPG / PNG',
              placeholder: 'Upload passport photo (JPG/PNG)',
              accept: '.jpg,.jpeg,.png',
              imageOnly: true,
              name: documents.photoProofName,
              previewUri: documents.urls?.photoProof,
            },
            {
              field: 'identityProof' as const,
              nameField: 'identityProofName' as const,
              title: '2. Full Aadhaar Card (Front & Back)',
              badge: 'PDF / JPG / PNG',
              placeholder: 'Upload front & back PDF/JPG/PNG',
              accept: '.pdf,.jpg,.jpeg,.png',
              imageOnly: false,
              name: documents.identityProofName,
              previewUri: documents.urls?.identityProof,
            },
            {
              field: 'signatureProof' as const,
              nameField: 'signatureProofName' as const,
              title: '3. Applicant Signature (Image)',
              badge: 'JPG / PNG',
              placeholder: 'Upload signature image (JPG/PNG)',
              accept: '.jpg,.jpeg,.png',
              imageOnly: true,
              name: documents.signatureProofName,
              previewUri: documents.urls?.signatureProof,
            },
            {
              field: 'addressProof' as const,
              nameField: 'addressProofName' as const,
              title: '4. Current Electricity Bill',
              badge: 'PDF / JPG / PNG',
              placeholder: 'Upload current electricity bill',
              accept: '.pdf,.jpg,.jpeg,.png',
              imageOnly: false,
              name: documents.addressProofName,
              previewUri: documents.urls?.addressProof,
            },
            {
              field: 'paymentScreenshot' as const,
              nameField: 'paymentScreenshotName' as const,
              title: '5. Membership Fee Payment Screenshot',
              badge: 'PDF / JPG / PNG',
              placeholder: 'Upload fee payment screenshot',
              accept: '.pdf,.jpg,.jpeg,.png',
              imageOnly: false,
              name: documents.paymentScreenshotName,
              previewUri: documents.urls?.paymentScreenshot,
            },
          ].map((slot) => (
            <div
              key={slot.field}
              className={`p-3.5 rounded-2xl border transition-colors ${
                fieldErrors[slot.field]
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-slate-200 bg-slate-50/70 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="text-xs font-bold text-[#06294D]">
                    {slot.title} <span className="text-rose-600">* Required</span>
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                  {slot.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-2 truncate">
                {slot.name || slot.placeholder}
              </p>
              {fieldErrors[slot.field] && (
                <p className="text-[11px] text-rose-600 font-semibold mb-2 flex items-center gap-1" role="alert">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{fieldErrors[slot.field]}</span>
                </p>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-2xs">
                  <Upload className="w-3 h-3" />
                  <span>{slot.name ? 'Replace Document' : 'Upload Document'}</span>
                  <input
                    type="file"
                    accept={slot.accept}
                    onChange={e => handleFileUpload(slot.field, slot.nameField, e, slot.imageOnly)}
                    className="hidden"
                  />
                </label>
                {slot.previewUri && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: slot.title,
                        uri: slot.previewUri!,
                        fileName: slot.name || slot.title,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-[11px] font-bold text-[#06294D] hover:bg-slate-100 cursor-pointer shadow-2xs"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Preview</span>
                  </button>
                )}
              </div>
            </div>
          ))}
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

      {/* Statutory Declarations (Checkboxes from APK) */}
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
