import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Printer,
  Award,
  ShieldCheck,
} from 'lucide-react';
import { useCurrentMember } from '../store/memberStore';
import { downloadMemberCertificatePdf } from '../utils/memberDocumentGenerator';
import { HrsjmLogo } from '@/components/common/HrsjmLogo';

function formatCertDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const MemberCertificatePage: React.FC = () => {
  const navigate = useNavigate();
  const { member } = useCurrentMember();

  const handleDownload = () => {
    downloadMemberCertificatePdf(member);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-full overflow-x-hidden">
      {/* Top Header / Back Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/member/dashboard')}
          className="inline-flex items-center justify-center sm:justify-start gap-2 bg-white border border-[#DCE4EC] rounded-lg px-3.5 py-2 text-xs sm:text-[13.5px] font-semibold text-[#06294D] hover:bg-slate-50 cursor-pointer self-start transition-colors"
        >
          <ArrowLeft size={16} color="#06294D" />
          <span>Back to Member Dashboard</span>
        </button>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white border border-[#DCE4EC] rounded-lg px-3 sm:px-4 py-2 text-xs sm:text-[13.5px] font-semibold text-[#06294D] hover:bg-slate-50 cursor-pointer transition-colors"
          >
            <Printer size={15} color="#06294D" className="shrink-0" />
            <span className="truncate">Print Certificate</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#FAD465] border border-[#E9B82E] rounded-lg px-3 sm:px-4.5 py-2 text-xs sm:text-[13.5px] font-bold text-[#06294D] hover:bg-[#f6cb4d] cursor-pointer transition-colors"
          >
            <Download size={15} color="#06294D" className="shrink-0" />
            <span className="truncate">Download PDF (A4)</span>
          </button>
        </div>
      </div>

      {/* Certificate Frame Preview */}
      <div className="flex justify-center w-full pb-2">
        <div className="w-full max-w-[920px] md:aspect-[1.414] md:min-h-[620px] bg-[#FEFCF6] shadow-[0_12px_40px_rgba(1,31,57,0.16)] rounded-lg p-2.5 sm:p-4 md:p-6 box-border flex">
          {/* Outer Gold Border */}
          <div className="border-[3px] sm:border-4 border-[#D4AF37] p-1.5 sm:p-2.5 flex-1 flex box-border relative min-w-0">
            {/* Inner Navy Border */}
            <div className="border-[1.5px] border-[#06294D] px-3 py-5 sm:px-6 sm:py-6 md:px-9 md:py-7 flex-1 flex flex-col items-center justify-between text-center relative box-border min-w-0 gap-3 sm:gap-2">
              {/* Corner Gold Squares */}
              <div className="absolute top-1 left-1 w-2 h-2 bg-[#D4AF37]" />
              <div className="absolute top-1 right-1 w-2 h-2 bg-[#D4AF37]" />
              <div className="absolute bottom-1 left-1 w-2 h-2 bg-[#D4AF37]" />
              <div className="absolute bottom-1 right-1 w-2 h-2 bg-[#D4AF37]" />

              {/* Certificate Header */}
              <div className="flex flex-col items-center gap-1 w-full">
                <div className="flex justify-center mb-1 sm:mb-2">
                  <HrsjmLogo size="lg" variant="dark" showWordmark={false} showIcon={true} />
                </div>
                <div className="font-serif text-sm sm:text-lg md:text-[22px] font-extrabold text-[#06294D] tracking-wide leading-snug">
                  Human Rights and Social Justice Mission
                </div>
                <div className="text-[8.5px] sm:text-[10px] text-[#B45309] font-semibold tracking-wider leading-relaxed max-w-full px-1">
                  MANAV ADHIKAR &amp; SAMAJIK NYAY • REGISTERED UNDER SOCIETIES REGISTRATION ACT XXI OF 1860
                </div>
                <div className="w-28 sm:w-[180px] h-[2px] bg-[#D4AF37] mt-1.5 sm:mt-2" />
              </div>

              {/* Title */}
              <div className="flex flex-col items-center w-full">
                <div className="font-serif text-base sm:text-xl md:text-2xl font-extrabold text-[#06294D] tracking-wider mt-1 sm:mt-2">
                  CERTIFICATE OF MEMBERSHIP
                </div>
                <div className="text-[11px] sm:text-[13px] text-slate-500 italic mt-1">
                  This is to proudly certify that
                </div>

                {/* Member Full Name */}
                <div className="font-serif text-xl sm:text-2xl md:text-[28px] font-extrabold text-[#0B2F52] mt-2 break-words max-w-full">
                  {member.fullName || 'HRSJM Member'}
                </div>
                <div className="w-40 sm:w-[260px] max-w-[85%] h-[2px] bg-[#D4AF37] mt-1 mb-2" />

                {/* Induction Paragraph */}
                <div className="text-[11px] sm:text-[12.5px] text-slate-700 max-w-[680px] leading-relaxed px-1">
                  is officially enrolled as an authorized{' '}
                  <strong>{member.categoryTitle}</strong> of the Mission, pledged to advocate
                  for human rights, protect social justice, and support community empowerment.
                </div>
              </div>

              {/* Details Box */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 w-full max-w-[560px] bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 sm:px-5 sm:py-2 my-1 sm:my-2">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[9px] font-bold text-slate-500 tracking-wider">
                    MEMBER ID
                  </span>
                  <span className="text-xs sm:text-[12.5px] font-bold text-[#06294D] truncate">
                    {member.membershipNumber || '—'}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[9px] font-bold text-slate-500 tracking-wider">
                    JOINED ON
                  </span>
                  <span className="text-xs sm:text-[12.5px] font-bold text-[#06294D]">
                    {formatCertDate(member.joiningDate)}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[9px] font-bold text-slate-500 tracking-wider">
                    VALID TILL
                  </span>
                  <span className="text-xs sm:text-[12.5px] font-bold text-[#06294D]">
                    {formatCertDate(member.validUpto)}
                  </span>
                </div>
              </div>

              {/* Signatures & Seal Section */}
              <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 w-full sm:px-5 mt-2">
                {/* Left Signatory */}
                <div className="flex flex-col items-center min-w-0">
                  <div className="w-full max-w-[140px] h-px bg-slate-400 mb-1.5" />
                  <div className="text-[10px] sm:text-[11.5px] font-bold text-[#06294D] leading-tight">
                    National President
                  </div>
                  <div className="text-[8px] sm:text-[9px] text-slate-500 leading-tight mt-0.5">
                    HRSJM Governing Council
                  </div>
                </div>

                {/* Center Official Gold Seal */}
                <div className="flex items-center justify-center">
                  <div className="w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-full bg-amber-100 border-2 sm:border-[2.5px] border-[#D4AF37] flex flex-col items-center justify-center shadow-[0_2px_8px_rgba(212,175,55,0.25)] shrink-0">
                    <span className="text-[8px] sm:text-[9.5px] font-black text-[#B45309]">
                      HRSJM
                    </span>
                    <span className="text-[5.5px] sm:text-[6.5px] font-extrabold text-[#B45309] mt-px">
                      OFFICIAL SEAL
                    </span>
                    <span className="text-[5px] sm:text-[6px] font-bold text-[#B45309] mt-0.5">
                      ★ VERIFIED ★
                    </span>
                  </div>
                </div>

                {/* Right Signatory */}
                <div className="flex flex-col items-center min-w-0">
                  <div className="w-full max-w-[140px] h-px bg-slate-400 mb-1.5" />
                  <div className="text-[10px] sm:text-[11.5px] font-bold text-[#06294D] leading-tight">
                    General Secretary
                  </div>
                  <div className="text-[8px] sm:text-[9px] text-slate-500 leading-tight mt-0.5">
                    Human Rights Mission Secretariat
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Verification & Trust Footer Box */}
      <div className="bg-white rounded-xl border border-[#DCE4EC] p-4 sm:p-5 md:px-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
          <div className="w-11 h-11 rounded-[10px] bg-[#FFF9E6] border border-[#FAD465] flex items-center justify-center shrink-0">
            <ShieldCheck size={22} color="#06294D" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm sm:text-[15px] font-bold text-[#0B2F52] mb-1">
              Official National Credential Verification
            </div>
            <div className="text-xs sm:text-[12.5px] text-[#4A5568] leading-relaxed break-words">
              This certificate is registered under Reference No.{' '}
              <strong>HRSJM-CERT-{member.membershipNumber || 'PENDING'}</strong>. It serves as
              legal confirmation of active standing and authorization to represent mission
              initiatives within the designated jurisdiction.
            </div>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 bg-[#06294D] hover:bg-[#093562] text-[#FAD465] font-bold text-[13px] px-4.5 py-2.5 rounded-lg border-none cursor-pointer shrink-0 w-full sm:w-auto transition-colors"
          onClick={handleDownload}
        >
          <Award size={16} />
          <span>Save Certificate</span>
        </button>
      </div>
    </div>
  );
};
