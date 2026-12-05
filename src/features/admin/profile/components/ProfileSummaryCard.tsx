import React from 'react';
import { Camera, ShieldCheck, IdCard, KeyRound, CheckCircle2, Clock } from 'lucide-react';
import type { AdminProfile } from '../types/profile.types';

interface ProfileSummaryCardProps {
  profile: AdminProfile;
  onChangeAvatar: () => void;
  onViewIdCard: () => void;
  onChangePassword: () => void;
  onEditPersonal: () => void;
}

export const ProfileSummaryCard: React.FC<ProfileSummaryCardProps> = ({
  profile,
  onChangeAvatar,
  onViewIdCard,
  onChangePassword,
  onEditPersonal,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 mb-6 w-full min-w-0 box-border">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 w-full min-w-0">
        {/* Left: Avatar + Details */}
        <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 w-full md:w-auto min-w-0 flex-1">
          {/* Avatar with Camera Button */}
          <div className="relative shrink-0">
            <div
              className="w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-[#06294D] flex items-center justify-center border-3 border-[#FAD465] shadow-md overflow-hidden cursor-pointer"
              onClick={onChangeAvatar}
              title="Change Profile Photo"
            >
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-[#FAD465]">
                  {(profile.fullName || 'AD').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeAvatar();
              }}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#06294D] border-2 border-white text-white flex items-center justify-center cursor-pointer shadow-md hover:bg-[#0B2F52] transition-colors"
              title="Upload new photo"
              aria-label="Upload photo"
            >
              <Camera size={13} strokeWidth={2.2} />
            </button>
          </div>

          {/* Info Column */}
          <div className="flex flex-col min-w-0 flex-1 w-full text-left">
            {/* Name & Badges */}
            <div className="flex flex-wrap items-center gap-2 mb-1.5 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-[#011F39] truncate max-w-full">
                {profile.fullName}
              </h1>
              <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                <CheckCircle2 size={12} className="text-emerald-600" />
                <span>{profile.accountStatus}</span>
              </div>
              <div className="inline-flex items-center bg-slate-100 text-[#06294D] text-[11px] font-bold px-2 py-0.5 rounded-md border border-slate-300 shrink-0">
                <span>{profile.adminId}</span>
              </div>
            </div>

            {/* Role & Designation */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-600 mb-3">
              <span className="font-semibold text-[#06294D]">{profile.role}</span>
              {profile.designation && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{profile.designation}</span>
                </>
              )}
            </div>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
              <div className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-slate-400 shrink-0" />
                <span>Member ID: <strong className="font-semibold text-slate-800">{profile.memberId || '—'}</strong></span>
              </div>
              <span className="hidden sm:inline text-slate-300">·</span>
              <div className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400 shrink-0" />
                <span>Member Since: <strong className="font-semibold text-slate-800">{profile.memberSince || '—'}</strong></span>
              </div>
              <span className="hidden sm:inline text-slate-300">·</span>
              <div className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-amber-500 shrink-0" />
                <span>Valid Till: <strong className="font-bold text-amber-700">{profile.validTill || '—'}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-row md:flex-col gap-2 shrink-0 w-full md:w-44 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
          <button
            type="button"
            onClick={onViewIdCard}
            className="col-span-2 sm:col-span-1 md:w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAD465] hover:bg-[#e9bf36] text-[#011F39] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            title="Open Dedicated ID Card View"
          >
            <IdCard size={15} />
            <span>My ID Card</span>
          </button>

          <button
            type="button"
            onClick={onEditPersonal}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs transition-colors cursor-pointer"
            title="Edit Personal Information"
          >
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={onChangePassword}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs transition-colors cursor-pointer"
            title="Change Account Password"
          >
            <KeyRound size={13} />
            <span>Password</span>
          </button>
        </div>
      </div>
    </div>
  );
};
