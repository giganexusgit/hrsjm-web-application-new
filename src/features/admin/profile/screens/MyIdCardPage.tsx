import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Download,
  ShieldCheck,
  QrCode,
  Calendar,
  CheckCircle2,
  FileCheck,
} from 'lucide-react';
import { useProfile } from '../store/profileStore';
import { IdCardSvgPreview } from '../components/IdCardSvgPreview';
import { profileService } from '../services/profileService';

export const MyIdCardPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useProfile();

  const handlePrint = () => {
    profileService.printIdCard(profile);
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto min-w-0 box-border overflow-x-hidden p-0 sm:p-2 md:p-4 pb-12">
      {/* Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 w-full min-w-0">
        <button
          type="button"
          onClick={() => navigate('/admin/profile')}
          className="inline-flex items-center gap-2 bg-transparent border-none text-[#06294D] text-sm font-semibold cursor-pointer p-0 hover:underline self-start"
        >
          <ArrowLeft size={16} color="#06294D" />
          <span>Back to Profile</span>
        </button>

        <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#06294D] text-xs sm:text-sm font-semibold shadow-xs cursor-pointer transition-colors"
          >
            <Printer size={15} color="#06294D" />
            <span>Print Badge</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAD465] hover:bg-[#e9bf36] text-[#011F39] text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Download size={15} color="#011F39" />
            <span>Download Official PDF</span>
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full min-w-0">
        {/* Left Side: Interactive 3D Card Display */}
        <div className="lg:col-span-5 xl:col-span-5 flex flex-col items-center bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs w-full min-w-0 box-border">
          <div className="flex items-center justify-between w-full mb-5">
            <span className="text-xs sm:text-sm font-bold text-[#06294D] uppercase tracking-wider">
              Central Administrative ID Card
            </span>
            <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 size={12} className="text-emerald-600" />
              <span>{profile.accountStatus}</span>
            </div>
          </div>

          <div className="w-full flex justify-center overflow-hidden">
            <IdCardSvgPreview profile={profile} interactive={true} />
          </div>

          <p className="text-xs text-slate-400 text-center mt-4 mb-0">
            Click the card or use the button above to flip between Front and Back views.
          </p>
        </div>

        {/* Right Side: Security Specs & Card Details */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col gap-6 w-full min-w-0">
          {/* Card Overview Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 w-full min-w-0 box-border">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5">
              <ShieldCheck size={18} color="#06294D" />
              <h2 className="text-base font-bold text-[#011F39] m-0">Official Credential Details</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 w-full min-w-0">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cardholder Name</span>
                <span className="text-sm font-semibold text-slate-900 break-words">{profile.fullName}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Administrative ID</span>
                <span className="text-sm font-bold text-[#06294D] break-words">{profile.adminId}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Central Member ID</span>
                <span className="text-sm font-bold text-amber-700 break-words">{profile.memberId}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Designation</span>
                <span className="text-sm font-semibold text-slate-900 break-words">{profile.designation || profile.role}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Executive Council</span>
                <span className="text-sm font-semibold text-slate-900 break-words">{profile.department || 'Central Executive Committee'}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Blood Group</span>
                <span className="text-sm font-bold text-red-600 break-words">{profile.bloodGroup || 'O+'}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Date of Issuance</span>
                <span className="text-sm font-semibold text-slate-900 break-words">{profile.issueDate || '12 Oct 2024'}</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Valid Through</span>
                <span className="text-sm font-bold text-emerald-700 break-words">{profile.validTill || '31 Dec 2027'}</span>
              </div>
            </div>
          </div>

          {/* Verification & Legal Security Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 w-full min-w-0 box-border">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5">
              <FileCheck size={18} color="#06294D" />
              <h2 className="text-base font-bold text-[#011F39] m-0">Security Specifications & Verification</h2>
            </div>

            <div className="flex flex-col gap-4 w-full min-w-0">
              <div className="flex items-start gap-3">
                <QrCode size={18} color="#06294D" className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <strong className="text-xs sm:text-sm font-bold text-[#011F39] block mb-0.5">
                    Cryptographic 2D Quick Response Pattern
                  </strong>
                  <p className="text-xs text-slate-500 leading-relaxed m-0">
                    Embedded high-contrast verification matrix linked to central HRSJM trust servers.
                    Scannable by law enforcement and institutional authorities.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck size={18} color="#C9971A" className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <strong className="text-xs sm:text-sm font-bold text-[#011F39] block mb-0.5">
                    Central Trust Seal & Dual Verification
                  </strong>
                  <p className="text-xs text-slate-500 leading-relaxed m-0">
                    Includes golden embossed watermark seal, registration  HR018201200116,
                    and countersigned by the National Registrar.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar size={18} color="#059669" className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <strong className="text-xs sm:text-sm font-bold text-[#011F39] block mb-0.5">
                    Statutory Validity Tenure
                  </strong>
                  <p className="text-xs text-slate-500 leading-relaxed m-0">
                    Valid across all Indian states and Union Territories through {profile.validTill || '31 Dec 2027'}.
                    Card renewal requires annual administrative review.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


