import React from 'react';
import { User, Mail, Phone, Calendar, Heart, MapPin, Edit3 } from 'lucide-react';
import type { AdminProfile } from '../types/profile.types';

interface PersonalInfoCardProps {
  profile: AdminProfile;
  onEdit: () => void;
}

export const PersonalInfoCard: React.FC<PersonalInfoCardProps> = ({ profile, onEdit }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 mb-6 w-full min-w-0 box-border">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#F0F5F9] flex items-center justify-center shrink-0">
            <User size={18} color="#06294D" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#011F39] m-0">Personal Information</h2>
            <p className="text-xs text-slate-500 m-0 mt-0.5">
              Your official identity credentials and communication records.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-300 text-[#06294D] text-xs font-semibold cursor-pointer transition-colors self-start sm:self-auto shrink-0"
        >
          <Edit3 size={14} color="#06294D" />
          <span>Edit Details</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 w-full min-w-0">
        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <User size={14} className="text-slate-500 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Full Legal Name
              </span>
            </div>
            <span className="text-sm font-semibold text-slate-900 break-words">{profile.fullName}</span>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Mail size={14} className="text-slate-500 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Email Address
              </span>
            </div>
            <span className="text-sm font-semibold text-slate-900 break-all">{profile.email}</span>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Phone size={14} className="text-slate-500 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Contact Number
              </span>
            </div>
            <span className="text-sm font-semibold text-slate-900 break-words">{profile.phone}</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-500 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Date of Birth
              </span>
            </div>
            <span className="text-sm font-semibold text-slate-900 break-words">
              {profile.dateOfBirth || '—'}
            </span>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Heart size={14} className="text-red-500 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Blood Group
              </span>
            </div>
            <span className="text-sm font-bold text-red-700 break-words">
              {profile.bloodGroup || '—'}
            </span>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Phone size={14} className="text-amber-600 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Emergency Contact
              </span>
            </div>
            <span className="text-sm font-semibold text-slate-900 break-words">
              {profile.emergencyContact || '—'}
            </span>
          </div>
        </div>

        <div className="col-span-1 sm:col-span-2 flex flex-col gap-1 min-w-0 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <MapPin size={14} className="text-slate-500 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Official Residential / Postal Address
            </span>
          </div>
          <span className="text-sm font-semibold text-slate-900 leading-relaxed break-words">
            {[profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ') || '—'}
          </span>
        </div>
      </div>
    </div>
  );
};
