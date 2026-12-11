import React, { useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Lock,
  KeyRound,
  Pencil,
  Building2,
  IdCard,
  Printer,
  Download,
  X,
  CheckCircle2,
  ShieldCheck,
  Camera,
  Trash2,
} from 'lucide-react';
import { useCurrentMember } from '../store/memberStore';
import { useAuth } from '@/features/auth/store/authStore';
import { authService } from '@/features/auth/services/authService';
import { getValidAvatarUrl, readAndCompressAvatarFile } from '@/utils/avatar';
import { MemberFlipCard } from '../components/MemberFlipCard';
import {
  downloadMemberCardPdf,
  printMemberCardHtml,
} from '../utils/memberDocumentGenerator';

export const MemberIdCardPage: React.FC = () => {
  const { member, updateProfile } = useCurrentMember();
  const { user } = useAuth();

  const [isEditPersonalOpen, setIsEditPersonalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const directAvatarInputRef = useRef<HTMLInputElement>(null);
  const modalAvatarInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const effectiveName = user?.full_name || member.fullName || 'Member';
  const effectiveEmail = user?.email || member.email || '';
  const effectivePhone =
    user?.mobile_number || (user as any)?.phone || member.phone || '';
  const effectiveDob =
    (user as any)?.date_of_birth || (user as any)?.dob || member.dob || 'Not provided';
  const effectiveId =
    (user as any)?.member_id || member.membershipNumber || (user?.id ? `HRSJM-${user.id.slice(0, 8).toUpperCase()}` : '');
  const currentAvatarUrl =
    getValidAvatarUrl(member.avatarUrl) || getValidAvatarUrl(user?.avatar);
  const effectiveAvatar =
    currentAvatarUrl ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300';

  const [formData, setFormData] = useState({
    fullName: effectiveName,
    email: effectiveEmail,
    phone: effectivePhone,
    dob: effectiveDob === 'Not provided' ? '' : effectiveDob,
    avatar: currentAvatarUrl as string | null,
  });

  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirm: '',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleOpenEditPersonal = () => {
    setFormData({
      fullName: effectiveName,
      email: effectiveEmail,
      phone: effectivePhone,
      dob: effectiveDob === 'Not provided' ? '' : effectiveDob,
      avatar: currentAvatarUrl,
    });
    setIsEditPersonalOpen(true);
  };

  const handleDirectAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const compressed = await readAndCompressAvatarFile(file);
      const ok = await updateProfile({ avatar: compressed });
      if (ok) {
        setFormData((prev) => ({ ...prev, avatar: compressed }));
        showToast('Profile photo updated successfully.');
      } else {
        showToast('Failed to update profile photo.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Could not process selected image.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleModalAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const compressed = await readAndCompressAvatarFile(file);
      setFormData((prev) => ({ ...prev, avatar: compressed }));
    } catch (err: any) {
      showToast(err?.message || 'Could not process selected image.');
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setPersonalError(null);
    const cleanPhone = formData.phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) {
      setPersonalError('Mobile number must be exactly 10 digits.');
      return;
    }
    setSavingPersonal(true);
    try {
      const dup = await authService.checkDuplicates({
        email: formData.email.trim(),
        mobile_number: cleanPhone,
        exclude_user_id: user?.id,
      });
      if (dup?.email_taken || dup?.mobile_taken) {
        setPersonalError(
          dup.email_message ||
            dup.mobile_message ||
            'Email or mobile number is already registered to another user.'
        );
        return;
      }

      const ok = await updateProfile({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: cleanPhone,
        dob: formData.dob || null,
        avatar: formData.avatar,
      });
      if (!ok) {
        setPersonalError('Failed to update personal information. Please try again.');
        return;
      }
      setIsEditPersonalOpen(false);
      showToast('Personal information updated successfully.');
    } catch (err: unknown) {
      setPersonalError(
        err instanceof Error ? err.message : 'Failed to update personal information.'
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!passwords.current) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!passwords.newPass || passwords.newPass !== passwords.confirm) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword({
        current_password: passwords.current,
        new_password: passwords.newPass,
        confirm_password: passwords.confirm,
      });
      setIsChangePasswordOpen(false);
      setPasswords({ current: '', newPass: '', confirm: '' });
      showToast('Password changed successfully.');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to change password. Please try again.';
      setPasswordError(message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-16 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#0C2340] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 size={16} className="text-[#F6B819]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0C2340]">
          My Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your personal information and account settings.
        </p>
      </div>

      {/* 2. Top Identity Summary Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex items-center gap-4">
        <div className="relative shrink-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-white shadow-xs bg-slate-100">
            <img
              src={effectiveAvatar}
              alt={effectiveName}
              className="w-full h-full object-cover"
            />
          </div>
          <input
            ref={directAvatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleDirectAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => directAvatarInputRef.current?.click()}
            className="w-5 h-5 rounded-full bg-[#0C2340] border-2 border-white text-white flex items-center justify-center absolute -bottom-0.5 -right-0.5 cursor-pointer shadow-xs disabled:opacity-60"
            title="Change profile photo"
            aria-label="Change profile photo"
          >
            <Pencil size={10} />
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#0C2340] truncate">
            {effectiveName}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Member</p>
          <div className="inline-block mt-1 px-2.5 py-0.5 rounded-md bg-[#EDF4FB] text-[#0C2340] font-bold text-xs tracking-wider border border-blue-100/60">
            {effectiveId}
          </div>
        </div>
      </div>

      {/* 3. Personal Information Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-1">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-[#0C2340] font-bold text-sm sm:text-base">
            <User size={18} className="text-[#0C2340]" />
            <span>Personal Information</span>
          </div>
          <button
            type="button"
            onClick={handleOpenEditPersonal}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors shadow-2xs"
          >
            <Pencil size={12} />
            <span>Edit</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-3.5">
            <div className="flex items-center gap-2.5 text-slate-500 font-medium">
              <User size={15} className="text-slate-400" />
              <span>Full Name</span>
            </div>
            <div className="font-bold text-[#0C2340]">{effectiveName}</div>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <div className="flex items-center gap-2.5 text-slate-500 font-medium">
              <Mail size={15} className="text-slate-400" />
              <span>Email Address</span>
            </div>
            <div className="font-bold text-[#0C2340]">{effectiveEmail}</div>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <div className="flex items-center gap-2.5 text-slate-500 font-medium">
              <Phone size={15} className="text-slate-400" />
              <span>Mobile Number</span>
            </div>
            <div className="font-bold text-[#0C2340]">{effectivePhone}</div>
          </div>

          <div className="flex items-center justify-between py-3.5">
            <div className="flex items-center gap-2.5 text-slate-500 font-medium">
              <Calendar size={15} className="text-slate-400" />
              <span>Date of Birth</span>
            </div>
            <div className="font-bold text-[#0C2340]">{effectiveDob}</div>
          </div>
        </div>
      </div>

      {/* 4. Security & Password Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-1">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-[#0C2340] font-bold text-sm sm:text-base">
            <Lock size={18} className="text-[#0C2340]" />
            <span>Security & Password</span>
          </div>
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors shadow-2xs"
          >
            <KeyRound size={12} />
            <span>Change</span>
          </button>
        </div>

        <div className="flex items-center justify-between py-3.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-slate-500 font-medium">
            <KeyRound size={15} className="text-slate-400" />
            <span>Password</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#0C2340] tracking-widest">••••••••••</span>
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-2.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Change
            </button>
          </div>
        </div>
      </div>

      {/* 5. Account Details Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-1">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-[#0C2340] font-bold text-sm sm:text-base">
            <Building2 size={18} className="text-[#0C2340]" />
            <span>Account Details</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-3.5">
            <span className="text-slate-500 font-medium">Role</span>
            <span className="font-bold text-[#0C2340]">Member</span>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <span className="text-slate-500 font-medium">Member ID</span>
            <span className="font-bold text-[#0C2340]">{effectiveId}</span>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <span className="text-slate-500 font-medium">Account Status</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EDF9F0] text-[#16A34A] font-semibold text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              Active
            </span>
          </div>
        </div>
      </div>

      {/* 6. Member ID Card Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-[#0C2340] font-bold text-sm sm:text-base">
            <IdCard size={18} className="text-[#0C2340]" />
            <span>Member ID Card</span>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href={`/verify/member/${encodeURIComponent(member.membershipNumber || 'HRSJM-47611')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-800 cursor-pointer shadow-2xs transition-colors"
            >
              <ShieldCheck size={13} className="text-emerald-600" />
              <span>Verify Status</span>
            </a>
            <button
              type="button"
              onClick={() => printMemberCardHtml(member)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-[#0C2340] cursor-pointer shadow-2xs transition-colors"
            >
              <Printer size={13} />
              <span>Print Badge</span>
            </button>
            <button
              type="button"
              onClick={() => downloadMemberCardPdf(member)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F6B819] hover:bg-[#e5aa14] text-[#0C2340] text-xs font-bold cursor-pointer shadow-xs transition-colors"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        <div className="max-w-lg mx-auto py-2">
          <MemberFlipCard member={member} interactive={true} />
        </div>
      </div>

      {/* 7. Edit Personal Info Modal */}
      {isEditPersonalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setIsEditPersonalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0C2340]">
                Edit Personal Information
              </h3>
              <button
                type="button"
                onClick={() => setIsEditPersonalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSavePersonal} className="space-y-3.5">
              {/* Profile Photo Picker */}
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#FAF7F0] border border-slate-200/80">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-xs bg-slate-200 shrink-0 flex items-center justify-center">
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt={formData.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-bold text-[#0C2340]">
                      {(formData.fullName || 'MB').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#0C2340]">Profile Photo</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <input
                      ref={modalAvatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleModalAvatarChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => modalAvatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C2340] text-white text-[11px] font-semibold hover:bg-[#123A66] cursor-pointer transition-colors"
                    >
                      <Camera size={12} />
                      <span>Change Photo</span>
                    </button>
                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, avatar: null })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 text-[11px] font-semibold hover:bg-rose-50 cursor-pointer transition-colors"
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                {personalError && (
                  <div className="mb-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {personalError}
                  </div>
                )}
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) =>
                    setFormData({ ...formData, dob: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditPersonalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPersonal}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#F6B819] hover:bg-[#e5aa14] text-[#0C2340] cursor-pointer shadow-xs disabled:opacity-60"
                >
                  {savingPersonal ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Change Password Modal */}
      {isChangePasswordOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setIsChangePasswordOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0C2340]">Change Password</h3>
              <button
                type="button"
                onClick={() => setIsChangePasswordOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              {passwordError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {passwordError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={passwords.current}
                  onChange={(e) =>
                    setPasswords({ ...passwords, current: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={passwords.newPass}
                  onChange={(e) =>
                    setPasswords({ ...passwords, newPass: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Confirm new password"
                  value={passwords.confirm}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirm: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-hidden focus:border-[#0C2340]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingPassword}
                  onClick={() => {
                    setPasswordError(null);
                    setIsChangePasswordOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#F6B819] hover:bg-[#e5aa14] text-[#0C2340] cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
