import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  MessageSquare,
  Send,
  X,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { useCurrentMember } from '../store/memberStore';
import { supportService } from '../../admin/support/services/supportService';
import type {
  SupportTicket,
  SupportTicketMessage,
  TicketStatus,
} from '../../admin/support/types/support.types';

// APK 3-Step Complaint Flow Components
import { ComplaintProgress } from '@/features/user/components/complaint/ComplaintProgress';
import {
  ComplaintStep1Details,
  type UploadedDoc,
} from '@/features/user/components/complaint/ComplaintStep1Details';
import {
  ComplaintStep2User,
  type UserDetailsForm,
} from '@/features/user/components/complaint/ComplaintStep2User';
import { ComplaintStep3Review } from '@/features/user/components/complaint/ComplaintStep3Review';
import { ComplaintSuccessView } from '@/features/user/components/complaint/ComplaintSuccessView';
import { HelpTopicSelectorModal } from '@/features/user/components/complaint/HelpTopicSelectorModal';
import type { HelpTopic } from '@/features/user/data/helpTopicsData';

const STATUS_BADGE_MAP: Record<TicketStatus, { label: string; cls: string }> = {
  SUBMITTED: { label: 'Submitted', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  UNDER_REVIEW: { label: 'Under Review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  RESOLVED: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CLOSED: { label: 'Closed', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const MemberSupportPage: React.FC = () => {
  const { member, fetchMember } = useCurrentMember();

  const [activeTab, setActiveTab] = useState<'NEW' | 'MY_TICKETS'>('NEW');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketMessages, setTicketMessages] = useState<SupportTicketMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const loadMyTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const res = await supportService.list({ limit: 50 });
      const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
      setTickets(list);
    } catch {
      // Keep existing tickets if offline
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    supportService
      .list({ limit: 50 })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
        setTickets(list);
      })
      .catch(() => {
        // Keep existing tickets if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const openTicketModal = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setReplyText('');
    setLoadingMessages(true);
    try {
      const msgs = await supportService.getMessages(ticket.id);
      setTicketMessages(Array.isArray(msgs) ? msgs : []);
    } catch {
      setTicketMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      const added = await supportService.addMessage(selectedTicket.id, {
        body: replyText.trim(),
      });
      setTicketMessages((prev) => [...prev, added]);
      setReplyText('');
    } catch {
      // ignore
    } finally {
      setSendingReply(false);
    }
  };

  // Wizard Step State (1: Complaint Details, 2: Your Details, 3: Review & Submit)
  const [step, setStep] = useState<number>(1);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Step 1: Complaint Details
  const [selectedTopics, setSelectedTopics] = useState<HelpTopic[]>([]);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [aadhaarFiles, setAadhaarFiles] = useState<UploadedDoc[]>([]);
  const [handwrittenFiles, setHandwrittenFiles] = useState<UploadedDoc[]>([]);
  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});

  // Step 2: Member Details (pre-filled from authenticated member profile)
  const [userForm, setUserForm] = useState<UserDetailsForm>({
    fullName: member.fullName || '',
    mobile: member.phone?.replace(/\D/g, '').slice(-10) || '',
    email: member.email || '',
    address: member.address?.line || '',
    policeStation: '',
    state: member.address?.state || 'Delhi',
    city: member.address?.city || 'Delhi',
  });
  const [step2Errors, setStep2Errors] = useState<Record<string, string>>({});

  // Step 1 Validation & Proceed
  const handleNextStep1 = () => {
    const errs: Record<string, string> = {};
    if (selectedTopics.length === 0) {
      errs.helpType = 'Please select at least one type of help you need.';
    }
    if (!subject.trim()) {
      errs.subject = 'Subject is required.';
    }
    if (!description.trim()) {
      errs.description = 'Detailed description is required.';
    } else if (description.length > 1000) {
      errs.description = 'Description must be 1000 characters or less.';
    }
    if (aadhaarFiles.length === 0 && handwrittenFiles.length === 0) {
      errs.documents = 'Please upload at least one supporting document (Aadhaar Card or Handwritten Complaint).';
    }

    setStep1Errors(errs);
    if (Object.keys(errs).length === 0) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Step 2 Validation & Proceed
  const handleNextStep2 = () => {
    const errs: Record<string, string> = {};
    if (!userForm.fullName.trim()) {
      errs.fullName = 'Full name is required.';
    }
    if (!userForm.mobile.trim()) {
      errs.mobile = 'Mobile number is required.';
    } else if (!/^[0-9]{10}$/.test(userForm.mobile.trim())) {
      errs.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!userForm.address.trim()) {
      errs.address = 'Full address is required.';
    }
    if (!userForm.policeStation.trim()) {
      errs.policeStation = 'Nearby police station is required.';
    }
    if (!userForm.state) {
      errs.state = 'Please select your state.';
    }
    if (!userForm.city) {
      errs.city = 'Please select your city.';
    }
    if (userForm.email.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(userForm.email.trim())) {
        errs.email = 'Enter a valid email address.';
      }
    }

    setStep2Errors(errs);
    if (Object.keys(errs).length === 0) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Step 3 Submission
  const handleSubmitComplaint = async () => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      const helpCategories =
        selectedTopics.length > 0
          ? selectedTopics.map((t) => t.title).join(', ')
          : 'Human Rights Grievance';

      const aadhaarNames =
        aadhaarFiles.length > 0 ? aadhaarFiles.map((f) => f.name).join(', ') : 'Not uploaded';

      const handwrittenNames =
        handwrittenFiles.length > 0 ? handwrittenFiles.map((f) => f.name).join(', ') : 'Not uploaded';

      const structuredDescription = `Complainant Information:
- Full Name: ${userForm.fullName}
- Member ID: ${member.membershipNumber || 'N/A'}
- Mobile: +91 ${userForm.mobile}
- Email: ${userForm.email || 'N/A'}
- Address: ${userForm.address}
- Nearby Police Station: ${userForm.policeStation}
- Location: ${userForm.city}, ${userForm.state}
- Type of Help: ${helpCategories}

Details of Grievance:
${description}

Verified Document Attachments:
- Aadhaar Card: ${aadhaarNames}
- Handwritten Complaint: ${handwrittenNames}`;

      let ticketRef = `TKT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const formattedSubject = subject.trim().startsWith('[')
        ? subject.trim()
        : `[${helpCategories}] ${subject.trim()}`.slice(0, 200);

      const created = await supportService.create({
        subject: formattedSubject,
        description: structuredDescription,
        source: 'web',
      });

      if (created?.id) {
        ticketRef = `TKT-${created.id.slice(0, 8).toUpperCase()}`;
        const uploadJobs = [
          ...aadhaarFiles
            .filter((d) => d.file)
            .map((d) => supportService.uploadTicketDocument(created.id, d.file!, `Aadhaar Card - ${d.name}`)),
          ...handwrittenFiles
            .filter((d) => d.file)
            .map((d) => supportService.uploadTicketDocument(created.id, d.file!, `Handwritten Complaint - ${d.name}`)),
        ];
        await Promise.allSettled(uploadJobs);
      }

      loadMyTickets();
      fetchMember(true);
      setSubmitSuccess(ticketRef);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit complaint. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setStep(1);
    setSelectedTopics([]);
    setSubject('');
    setDescription('');
    setAadhaarFiles([]);
    setHandwrittenFiles([]);
    setStep1Errors({});
    setStep2Errors({});
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  return (
    <div className="space-y-6 font-sans pb-16">
      {/* Top Switcher: File Complaint vs My Submitted Complaints */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-[#DCE4EC] shadow-2xs">
        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('NEW')}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'NEW'
                ? 'bg-[#06294D] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PlusCircle size={14} />
            <span>File a Complaint</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('MY_TICKETS');
              loadMyTickets();
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeTab === 'MY_TICKETS'
                ? 'bg-[#06294D] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText size={14} />
            <span>My Complaints ({tickets.length})</span>
          </button>
        </div>

        {activeTab === 'MY_TICKETS' && (
          <button
            type="button"
            onClick={loadMyTickets}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
          >
            <RefreshCw size={13} className={loadingTickets ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {activeTab === 'MY_TICKETS' ? (
        <div className="bg-white rounded-3xl border border-[#DCE4EC] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-black text-[#011F39]">
                Submitted Complaints &amp; Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live updates from the HRSJM Grievance &amp; Support Cell.
              </p>
            </div>
          </div>

          {loadingTickets && tickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading your complaints...
            </div>
          ) : tickets.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <FileText size={32} className="mx-auto text-slate-300" />
              <h3 className="font-bold text-slate-700 text-sm">No complaints submitted yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Any grievance or support request you file will appear here with real-time admin review updates.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('NEW')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAD465] text-[#06294D] text-xs font-bold cursor-pointer"
              >
                <PlusCircle size={14} />
                <span>File New Complaint</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((ticket) => {
                const badge = STATUS_BADGE_MAP[ticket.status] || STATUS_BADGE_MAP.SUBMITTED;
                return (
                  <div
                    key={ticket.id}
                    onClick={() => openTicketModal(ticket)}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#06294D]/40 bg-slate-50/50 hover:bg-white transition cursor-pointer space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#06294D] bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                        TKT-{ticket.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                      >
                        {ticket.status === 'RESOLVED' ? (
                          <CheckCircle2 size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        {badge.label}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-[#011F39] leading-snug">
                      {ticket.subject}
                    </h3>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                      <span>
                        Filed on{' '}
                        {new Date(ticket.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#06294D]">
                        <MessageSquare size={12} />
                        <span>View Updates</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : submitSuccess ? (
        <ComplaintSuccessView
          ticketId={submitSuccess}
          onViewTickets={() => {
            handleResetForm();
            setActiveTab('MY_TICKETS');
            loadMyTickets();
          }}
          onReset={handleResetForm}
        />
      ) : (
        <div className="p-6 sm:p-8 md:p-10 rounded-3xl bg-white border border-[#DCE4EC] shadow-2xs space-y-6">
          {/* Header (1:1 APK Reference) */}
          <div className="text-center space-y-1.5 border-b border-slate-100 pb-5">
            <h1 className="text-2xl sm:text-3xl font-serif font-black text-[#011F39] tracking-tight">
              File a Complaint / Get Help
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto font-medium">
              Please provide the details below. Our team will review your complaint and get in touch with you.
            </p>
          </div>

          {/* 3-Step Stepper Progress (1:1 APK Reference) */}
          <ComplaintProgress
            currentStep={step}
            onStepClick={(targetStep) => {
              if (targetStep < step) setStep(targetStep);
            }}
          />

          {/* Step 1: Complaint Details */}
          {step === 1 && (
            <ComplaintStep1Details
              selectedTopics={selectedTopics}
              onOpenTopicModal={() => setIsTopicModalOpen(true)}
              onRemoveTopic={(id) => setSelectedTopics((prev) => prev.filter((t) => t.id !== id))}
              subject={subject}
              setSubject={setSubject}
              description={description}
              setDescription={setDescription}
              aadhaarFiles={aadhaarFiles}
              setAadhaarFiles={setAadhaarFiles}
              handwrittenFiles={handwrittenFiles}
              setHandwrittenFiles={setHandwrittenFiles}
              errors={step1Errors}
              onNext={handleNextStep1}
            />
          )}

          {/* Step 2: Member Details */}
          {step === 2 && (
            <ComplaintStep2User
              form={userForm}
              setForm={setUserForm}
              errors={step2Errors}
              onBack={() => setStep(1)}
              onNext={handleNextStep2}
            />
          )}

          {/* Step 3: Review & Submit */}
          {step === 3 && (
            <ComplaintStep3Review
              selectedTopics={selectedTopics}
              subject={subject}
              description={description}
              aadhaarFiles={aadhaarFiles}
              handwrittenFiles={handwrittenFiles}
              userForm={userForm}
              onEditStep={(target) => setStep(target)}
              onBack={() => setStep(2)}
              onSubmit={handleSubmitComplaint}
              isSubmitting={isSubmitting}
              errorMessage={submitError}
            />
          )}
        </div>
      )}

      {/* Help Topic Multi-Select Modal */}
      <HelpTopicSelectorModal
        isOpen={isTopicModalOpen}
        selectedTopics={selectedTopics}
        onClose={() => setIsTopicModalOpen(false)}
        onConfirm={(topics) => {
          setSelectedTopics(topics);
          if (topics.length > 0) {
            setStep1Errors((prev) => {
              const copy = { ...prev };
              delete copy.helpType;
              return copy;
            });
          }
          setIsTopicModalOpen(false);
        }}
      />

      {/* Ticket Detail & Admin Reply Thread Modal */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-bold text-[#06294D]">
                  TKT-{selectedTicket.id.slice(0, 8).toUpperCase()}
                </span>
                <h3 className="text-base font-bold text-[#011F39] mt-0.5 break-words">
                  {selectedTicket.subject}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-44 overflow-y-auto">
              {selectedTicket.description}
            </div>

            {selectedTicket.resolution_note && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <span className="font-bold block mb-0.5">Official Resolution Note</span>
                <span>{selectedTicket.resolution_note}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#011F39]">Case Updates &amp; Messages</div>
              {loadingMessages ? (
                <div className="text-xs text-slate-400 py-3">Loading messages...</div>
              ) : ticketMessages.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  No replies yet. Our support cell will respond here shortly.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {ticketMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#06294D]">
                          {msg.author?.full_name || 'Support Team'}
                        </span>
                        <span className="text-slate-400">
                          {new Date(msg.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{msg.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendReply} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a follow-up message..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-hidden focus:border-[#06294D]"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sendingReply}
                  className="px-3.5 py-2 rounded-xl bg-[#06294D] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Send size={13} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberSupportPage;
