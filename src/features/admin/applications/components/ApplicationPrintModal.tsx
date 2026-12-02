import React, { useRef } from 'react';
import type { MembershipApplicationItem } from '../types/applications.types';
import {
  Printer,
  X,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { getValidAvatarUrl } from '@/utils/avatar';

interface ApplicationPrintModalProps {
  isOpen: boolean;
  application: MembershipApplicationItem | null;
  onClose: () => void;
}

export const ApplicationPrintModal: React.FC<ApplicationPrintModalProps> = ({
  isOpen,
  application,
  onClose,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  useLockBodyScroll(Boolean(isOpen && application));

  if (!isOpen || !application) return null;

  const handlePrint = () => {
    window.print();
  };

  const isSeeker =
    application.accountType === 'seeker' ||
    (application.membershipType && application.membershipType.toLowerCase().includes('seeker')) ||
    (application.applicationId && application.applicationId.toUpperCase().startsWith('HRSJM-SEK'));

  const appId = application.applicationId || application.id;
  const candidateName = application.applicantName?.trim();
  const postCategory = application.membershipType?.trim();
  const validPhotoUrl = getValidAvatarUrl(application.avatarUrl);
  const rawSubmissionDate = application.submittedDate || application.submittedAt;
  const submissionDate = (() => {
    if (!rawSubmissionDate) return '';
    const parsed = new Date(rawSubmissionDate);
    if (!Number.isNaN(parsed.getTime()) && /\d{4}-\d{2}-\d{2}/.test(rawSubmissionDate)) {
      return parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    return rawSubmissionDate;
  })();

  // Collect only real, non-empty personal fields
  const personalFields: { label: string; value: string }[] = [];
  if (candidateName) personalFields.push({ label: 'Full Name', value: candidateName });
  if (application.fatherName?.trim()) personalFields.push({ label: "Father's / Husband's Name", value: application.fatherName.trim() });
  if (application.dob?.trim()) personalFields.push({ label: 'Date of Birth', value: application.dob.trim() });
  if (application.gender?.trim()) personalFields.push({ label: 'Gender', value: application.gender.trim() });
  if (application.phone?.trim()) personalFields.push({ label: 'Mobile Number', value: application.phone.trim() });
  if (application.email?.trim()) personalFields.push({ label: 'Email Address', value: application.email.trim() });
  if (application.qualificationRequirement?.trim()) {
    personalFields.push({ label: 'Qualification', value: application.qualificationRequirement.trim() });
  }
  if (application.occupation?.trim()) personalFields.push({ label: 'Profession / Occupation', value: application.occupation.trim() });

  // Collect only real, non-empty address fields
  const addressFields: { label: string; value: string }[] = [];
  if (application.address?.trim()) addressFields.push({ label: 'Full Residential Address', value: application.address.trim() });
  if (application.policeStation?.trim()) addressFields.push({ label: 'Police Station (Thana)', value: application.policeStation.trim() });
  if (application.district?.trim()) addressFields.push({ label: 'District', value: application.district.trim() });
  if (application.stateChapter?.trim()) addressFields.push({ label: 'State Chapter', value: application.stateChapter.trim() });

  // Collect only real uploaded documents (exclude synthetic/mock samples)
  const realDocs = Array.isArray(application.documents)
    ? application.documents.filter((d) => {
      if (!d || (!d.title && !d.fileName)) return false;
      const uri = String(d.uri || '').trim();
      const docId = String(d.id || '').trim();
      if (
        uri.includes('sample_aadhaar') ||
        uri.includes('sample_address') ||
        uri.includes('sample_qualification') ||
        uri.startsWith('data:image/svg+xml')
      ) {
        return false;
      }
      if (/^doc-.*-(aadhaar|address|qual|qualification|photo|idproof)$/i.test(docId)) {
        return false;
      }
      return true;
    })
    : [];

  // Dynamic sequential section numbering
  let nextSection = 1;
  const personalSectionNum = personalFields.length > 0 ? nextSection++ : null;
  const addressSectionNum = addressFields.length > 0 ? nextSection++ : null;
  const docsSectionNum = realDocs.length > 0 ? nextSection++ : null;
  const remarksSectionNum = application.adminNotes?.trim() ? nextSection++ : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1080,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(6, 41, 77, 0.8)',
        backdropFilter: 'blur(5px)',
        padding: '16px',
        overflowY: 'auto',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Dynamic @media print CSS injection */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #hrsjm-printable-application, #hrsjm-printable-application * {
            visibility: visible !important;
          }
          #hrsjm-printable-application {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            min-height: 100% !important;
            margin: 0 !important;
            padding: 8mm 12mm !important;
            background: #FFFFFF !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
        }
      `}</style>

      <div
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '94vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          boxShadow: '0 25px 60px rgba(6, 41, 77, 0.4)',
          border: '1px solid #CBD5E1',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Control Bar (Hidden on print) */}
        <div
          className="no-print"
          style={{
            padding: '16px 24px',
            backgroundColor: '#06294D',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #1E3A5F',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'rgba(250, 212, 101, 0.15)',
                color: '#FAD465',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid rgba(250, 212, 101, 0.3)',
              }}
            >
              <Printer size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
                {isSeeker ? 'Print Humanitarian Aid Application' : 'Print Official Membership Application'}
              </h3>
              <p style={{ fontSize: '12px', color: '#CBD5E1', margin: '2px 0 0' }}>
                {appId && <>Ref ID: <strong style={{ color: '#FAD465' }}>{appId}</strong> • </>}
                {candidateName}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                backgroundColor: '#FAD465',
                color: '#06294D',
                border: 'none',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              }}
              className="hover:bg-[#E9B82E] transition"
            >
              <Printer size={16} />
              <span>Print Application</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#FFFFFF',
                cursor: 'pointer',
                padding: '8px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Close"
              className="hover:bg-white/20 transition"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Document Container */}
        <div
          className="p-3 sm:p-6"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            backgroundColor: '#E2E8F0',
          }}
        >
          {/* Printable Official Application Form Sheet */}
          <div
            id="hrsjm-printable-application"
            ref={printAreaRef}
            style={{
              width: '100%',
              maxWidth: '780px',
              margin: '0 auto',
              backgroundColor: '#FFFFFF',
              border: '2px solid #06294D',
              outline: '4px solid #FFFFFF',
              borderRadius: '6px',
              padding: '24px 28px',
              boxShadow: '0 8px 30px rgba(6, 41, 77, 0.12)',
              position: 'relative',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              color: '#0F172A',
              boxSizing: 'border-box',
            }}
          >
            {/* Top Official Header */}
            <div
              className="flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              style={{
                borderBottom: '2px solid #06294D',
                paddingBottom: '16px',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0, flex: 1 }}>
                <img
                  src="/hrsjm_logo.png"
                  alt="HRSJM Logo"
                  style={{ width: '64px', height: '64px', objectFit: 'contain', flexShrink: 0 }}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <h1
                    style={{
                      fontSize: '17px',
                      fontWeight: 900,
                      color: '#06294D',
                      margin: 0,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      lineHeight: 1.25,
                    }}
                  >
                    HUMAN RIGHTS AND SOCIAL JUSTICE MISSION
                  </h1>
                  <h2
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#B45309',
                      margin: '2px 0 0',
                    }}
                  >
                    मानव अधिकार एवं सामाजिक न्याय मिशन
                  </h2>
                  <p style={{ fontSize: '10px', color: '#334155', fontWeight: 700, margin: '4px 0 0' }}>
                    GOVT. REGD. : HR018201200116 &nbsp;•&nbsp; PAN : AAAAH9154M
                  </p>
                  <p style={{ fontSize: '9.5px', color: '#475569', margin: '3px 0 0', lineHeight: 1.4 }}>
                    <strong>Address :</strong> Human Rights (National Administrtion Office), Sir Mathuradas Vasanji Rd, Chimatpada, Marol Naka, Andheri East, Mumbai, Maharashtra - 400059, India
                  </p>
                  <p style={{ fontSize: '9.5px', color: '#06294D', fontWeight: 600, margin: '2px 0 0' }}>
                    HELP-LINE NO : 7021057853 &nbsp;•&nbsp; MAIL ID : enquiry@hrsjm.org
                  </p>
                </div>
              </div>

              {/* Form Metadata Box */}
              {(appId || application.status) && (
                <div
                  style={{
                    textAlign: 'right',
                    padding: '8px 12px',
                    backgroundColor: '#FAF7F0',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    flexShrink: 0,
                  }}
                >
                  {appId && (
                    <>
                      <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                        Application Number
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#06294D', fontFamily: 'monospace' }}>
                        {appId}
                      </div>
                    </>
                  )}
                  {application.status && (
                    <div style={{ fontSize: '10px', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
                      Status: {application.status.replace(/_/g, ' ').toUpperCase()}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Application Title Banner */}
            <div
              style={{
                backgroundColor: isSeeker ? '#B45309' : '#06294D',
                color: '#FFFFFF',
                textAlign: 'center',
                padding: '8px 12px',
                borderRadius: '6px',
                marginBottom: '18px',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {isSeeker
                  ? 'Humanitarian Aid & Donation Seeker Application Form'
                  : 'National Cadre Membership Enrolment Form'}
              </div>
              <div style={{ fontSize: '11px', color: '#FAD465', fontWeight: 600 }}>
                {isSeeker
                  ? 'मानवतावादी सहायता एवं दान याचक आवेदन पत्र'
                  : 'राष्ट्रीय सदस्यता नामांकन आवेदन पत्र'}
              </div>
            </div>

            {/* Section 1: Candidate Photo & Key Post / Aid Summary */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: validPhotoUrl ? 'minmax(0, 1fr) 132px' : '1fr',
                gap: '16px',
                marginBottom: '18px',
                backgroundColor: '#FAF7F0',
                border: '1px solid #E2E8F0',
                borderLeft: `4px solid ${isSeeker ? '#B45309' : '#06294D'}`,
                borderRadius: '8px',
                padding: '14px 16px',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', minWidth: 0 }}>
                {postCategory && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      {isSeeker ? 'Assistance / Aid Category' : 'Applied Cadre / Designation'}
                    </span>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#06294D' }}>
                      {postCategory}
                    </div>
                  </div>
                )}

                {submissionDate && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      Date of Application
                    </span>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#06294D' }}>
                      {submissionDate}
                    </div>
                  </div>
                )}

                {application.stateChapter && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      State Chapter
                    </span>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
                      {application.stateChapter}
                    </div>
                  </div>
                )}

                {!isSeeker && application.validityDays && application.validityDays > 0 && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      Membership Validity
                    </span>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#059669' }}>
                      {application.validityDays} Days ({Math.round(application.validityDays / 365)} Year Official Term)
                    </div>
                  </div>
                )}

                {application.amount !== undefined && application.amount !== null && application.amount !== '' && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      {isSeeker ? 'Requested Aid Amount' : 'Enrolment / Package Fee'}
                    </span>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: isSeeker ? '#B45309' : '#06294D' }}>
                      ₹{Number(application.amount).toLocaleString('en-IN')}{' '}
                      {application.paymentStatus && !isSeeker ? `(${application.paymentStatus})` : ''}
                    </div>
                  </div>
                )}

                {application.transactionId && (
                  <div style={{ minWidth: 0 }}>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      Payment Ref / Txn ID
                    </span>
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: '#0284C7',
                        fontFamily: 'monospace',
                        wordBreak: 'break-all',
                        overflowWrap: 'anywhere',
                        lineHeight: 1.35,
                      }}
                    >
                      {application.transactionId}
                    </div>
                  </div>
                )}

                {application.paymentMethod && (
                  <div>
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                      Payment Mode
                    </span>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#1E293B' }}>
                      {application.paymentMethod}
                    </div>
                  </div>
                )}
              </div>

              {/* Applicant Photo Box (Only shown if valid photo is available) */}
              {validPhotoUrl && (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: '120px',
                      height: '140px',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      margin: '0 auto',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#FAF7F0',
                    }}
                  >
                    <img
                      src={validPhotoUrl}
                      alt={candidateName || 'Applicant'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '9px', color: '#64748B', fontWeight: 600, marginTop: '4px' }}>
                    Applicant Photograph
                  </div>
                </div>
              )}
            </div>

            {/* Section 2: Personal Particulars (Only rendered if fields exist) */}
            {personalFields.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#06294D',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '10px',
                    borderBottom: '1.5px solid #06294D',
                    paddingBottom: '5px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span style={{ width: '4px', height: '13px', backgroundColor: isSeeker ? '#B45309' : '#FAD465', borderRadius: '2px', display: 'inline-block' }} />
                  <span>{personalSectionNum}. Personal Particulars / व्यक्तिगत विवरण</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '8px',
                    fontSize: '11.5px',
                  }}
                >
                  {personalFields.map(f => (
                    <div
                      key={f.label}
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '7px 10px',
                      }}
                    >
                      <span style={{ fontSize: '9.5px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                        {f.label}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#06294D', wordBreak: 'break-word' }}>
                        {f.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 3: Residential Address & Jurisdiction (Only rendered if fields exist) */}
            {addressFields.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#06294D',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '10px',
                    borderBottom: '1.5px solid #06294D',
                    paddingBottom: '5px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span style={{ width: '4px', height: '13px', backgroundColor: isSeeker ? '#B45309' : '#FAD465', borderRadius: '2px', display: 'inline-block' }} />
                  <span>{addressSectionNum}. Residential Address &amp; Jurisdiction / आवासीय पता</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '8px',
                    fontSize: '11.5px',
                  }}
                >
                  {addressFields.map(f => (
                    <div
                      key={f.label}
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '7px 10px',
                      }}
                    >
                      <span style={{ fontSize: '9.5px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                        {f.label}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#1E293B', wordBreak: 'break-word' }}>
                        {f.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 4: Attached Verification Documents (Only rendered if documents exist) */}
            {realDocs.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#06294D',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '10px',
                    borderBottom: '1.5px solid #06294D',
                    paddingBottom: '5px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span style={{ width: '4px', height: '13px', backgroundColor: isSeeker ? '#B45309' : '#FAD465', borderRadius: '2px', display: 'inline-block' }} />
                  <span>{docsSectionNum}. Attached Verification Documents / संलग्न दस्तावेज ({realDocs.length})</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px', fontSize: '11px' }}>
                  {realDocs.map((doc, idx) => (
                    <div
                      key={doc.id || idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '8px 10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <CheckCircle2 size={14} color="#059669" style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: '#06294D', wordBreak: 'break-word' }}>
                            {doc.title || doc.fileName}
                          </div>
                          {doc.fileName && doc.title !== doc.fileName && (
                            <div style={{ fontSize: '10px', color: '#64748B', wordBreak: 'break-all' }}>
                              {doc.fileName}
                            </div>
                          )}
                        </div>
                      </div>
                      {doc.verified && (
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 700,
                            color: '#047857',
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            borderRadius: '999px',
                            padding: '2px 7px',
                            flexShrink: 0,
                          }}
                        >
                          Verified
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 5: Administrative Remarks / Notes (Only rendered if present) */}
            {application.adminNotes?.trim() && (
              <div style={{ marginBottom: '16px' }}>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#06294D',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    marginBottom: '6px',
                    borderBottom: '1px solid #CBD5E1',
                    paddingBottom: '4px',
                  }}
                >
                  {remarksSectionNum}. Administrative Scrutiny Notes
                </div>
                <div style={{ fontSize: '11.5px', color: '#334155', fontStyle: 'italic', backgroundColor: '#F8FAFC', padding: '8px 12px', borderRadius: '6px' }}>
                  {application.adminNotes.trim()}
                </div>
              </div>
            )}

            {/* Rejection Notice (Only rendered if rejected) */}
            {application.rejectionReason?.trim() && (
              <div style={{ marginBottom: '16px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', padding: '10px 14px', borderRadius: '6px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase' }}>
                  Application Rejection Reason
                </div>
                <div style={{ fontSize: '11.5px', color: '#991B1B', marginTop: '4px' }}>
                  {application.rejectionReason.trim()}
                </div>
              </div>
            )}

            {/* Solemn Declaration & Mission Pledge */}
            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '10px 14px',
                marginBottom: '20px',
                fontSize: '10px',
                color: '#475569',
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: '#06294D' }}>Solemn Declaration &amp; Mission Pledge:</strong>
              <p style={{ margin: '4px 0 0' }}>
                I hereby solemnly affirm and declare that the particulars furnished above are true, complete, and authentic to the best of my knowledge. I promise to abide by the Constitution, bylaws, and ethical charter of HUMAN RIGHTS AND SOCIAL JUSTICE MISSION. I shall relentlessly protect the constitutional and humanitarian rights of all citizens without distinction of caste, religion, gender, or status.
              </p>
            </div>

            {/* Signatures & Seal Section */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
                paddingTop: '16px',
                borderTop: '2px dashed #CBD5E1',
                textAlign: 'center',
              }}
            >
              <div>
                <div style={{ height: '38px' }} />
                <div style={{ borderTop: '1px solid #000000', paddingTop: '4px', fontSize: '10px', fontWeight: 700, color: '#06294D' }}>
                  {isSeeker ? 'Applicant / Seeker Signature' : 'Candidate / Member Signature'}
                </div>
              </div>

              <div>
                <div style={{ height: '38px' }} />
                <div style={{ borderTop: '1px solid #000000', paddingTop: '4px', fontSize: '10px', fontWeight: 700, color: '#06294D' }}>
                  Verification Officer Seal &amp; Sign
                </div>
              </div>

              <div>
                <div style={{ height: '38px' }} />
                <div style={{ borderTop: '1px solid #000000', paddingTop: '4px', fontSize: '10px', fontWeight: 700, color: '#06294D' }}>
                  National Administration Office Clearance
                </div>
              </div>
            </div>

            {/* Bottom Footer Notice */}
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              style={{
                marginTop: '16px',
                paddingTop: '8px',
                borderTop: '1px solid #E2E8F0',
                fontSize: '9px',
                color: '#64748B',
              }}
            >
              <span>HUMAN RIGHTS AND SOCIAL JUSTICE MISSION • Regd: HR018201200116 • Helpline: 7021057853 • enquiry@hrsjm.org</span>
              <span>Printed: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions (Hidden on print) */}
        <div
          className="no-print"
          style={{
            padding: '14px 24px',
            backgroundColor: '#FFFFFF',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} color="#059669" />
            <span>Official A4 Print Format • Only verified applicant records included</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#475569',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              className="hover:bg-slate-50 transition"
            >
              Close
            </button>

            <button
              type="button"
              onClick={handlePrint}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#06294D',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(6, 41, 77, 0.2)',
              }}
              className="hover:bg-[#011F39] transition"
            >
              <Printer size={15} color="#FAD465" />
              <span>Print Application Form</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
