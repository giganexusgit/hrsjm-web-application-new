import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Lock,
  KeyRound,
  Building,
  CheckCircle2,
  BadgeCheck,
  CreditCard,
  Pencil,
  ChevronRight,
  Eye,
  EyeOff,
  X,
  Save,
  AlertCircle,
  Key,
  Camera,
  Trash2,
} from 'lucide-react';
import { useUserAuth } from '../store/userAuthStore';
import { authService } from '@/features/auth/services/authService';
import { authStore } from '@/features/auth/store/authStore';
import { getValidAvatarUrl, readAndCompressAvatarFile } from '@/utils/avatar';
import { CalendarDatePicker } from '../../../components/common/CalendarDatePicker';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80';

export const UserProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, setUser } = useUserAuth();

  // State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.mobile_number || '');
  const [dob, setDob] = useState((user as any)?.dob || (user as any)?.date_of_birth || '');
  const [bloodGroup, setBloodGroup] = useState(user?.blood_group || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');
  const [address, setAddress] = useState(user?.address || '');

  // Modals state
  const [isEditPersonalOpen, setIsEditPersonalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  useLockBodyScroll(isEditPersonalOpen || isChangePasswordOpen || isStatusModalOpen);

  // Edit form state
  const [editFullName, setEditFullName] = useState(fullName);
  const [editEmail, setEditEmail] = useState(email);
  const [editPhone, setEditPhone] = useState(phone);
  const [editDob, setEditDob] = useState(dob);
  const [editBloodGroup, setEditBloodGroup] = useState(bloodGroup);
  const [editState, setEditState] = useState(stateName);
  const [editCity, setEditCity] = useState(city);
  const [editAddress, setEditAddress] = useState(address);
  const [editAvatar, setEditAvatar] = useState<string | null>(getValidAvatarUrl(user?.avatar));
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);

  const directAvatarInputRef = useRef<HTMLInputElement>(null);
  const modalAvatarInputRef = useRef<HTMLInputElement>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch live user on mount
  useEffect(() => {
    let mounted = true;
    authService.fetchMe().then((fresh) => {
      if (mounted && fresh) {
        setUser(fresh as any);
        if (fresh.full_name) {
          setFullName(fresh.full_name);
          setEditFullName(fresh.full_name);
        }
        if (fresh.email) {
          setEmail(fresh.email);
          setEditEmail(fresh.email);
        }
        if (fresh.mobile_number) {
          setPhone(fresh.mobile_number);
          setEditPhone(fresh.mobile_number);
        }
        if ((fresh as any).dob || (fresh as any).date_of_birth) {
          const freshDob = (fresh as any).dob || (fresh as any).date_of_birth;
          setDob(freshDob);
          setEditDob(freshDob);
        }
        if (fresh.blood_group) {
          setBloodGroup(fresh.blood_group);
          setEditBloodGroup(fresh.blood_group);
        }
        if (fresh.state) {
          setStateName(fresh.state);
          setEditState(fresh.state);
        }
        if (fresh.city) {
          setCity(fresh.city);
          setEditCity(fresh.city);
        }
        if (fresh.address) {
          setAddress(fresh.address);
          setEditAddress(fresh.address);
        }
      }
    }).catch(() => {
      if (mounted) {
        showToast('Could not refresh latest profile from server.', 'error');
      }
    });
    return () => {
      mounted = false;
    };
  }, [setUser]);

  const handleOpenEditPersonal = () => {
    setEditFullName(fullName);
    setEditEmail(email);
    setEditPhone(phone);
    setEditDob(dob);
    setEditBloodGroup(bloodGroup);
    setEditState(stateName);
    setEditCity(city);
    setEditAddress(address);
    setEditAvatar(getValidAvatarUrl(user?.avatar));
    setIsEditPersonalOpen(true);
  };

  const handleDirectAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const compressed = await readAndCompressAvatarFile(file);
      const updated = await authService.updateMe({ avatar: compressed });
      const mergedUser = { ...(user as any), ...(updated || {}), avatar: compressed };
      setUser(mergedUser);
      authStore.updateUserState(mergedUser);
      setEditAvatar(compressed);
      showToast('Profile photo updated successfully.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update profile photo.', 'error');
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
      setEditAvatar(compressed);
    } catch (err: any) {
      showToast(err?.message || 'Could not process selected image.', 'error');
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setPersonalError(null);
    const cleanPhone = editPhone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) {
      setPersonalError('Mobile number must be exactly 10 digits.');
      return;
    }
    setSavingPersonal(true);
    try {
      const dup = await authService.checkDuplicates({
        email: editEmail.trim(),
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

      const updated = await authService.updateMe({
        full_name: editFullName.trim(),
        email: editEmail.trim(),
        mobile_number: cleanPhone,
        avatar: editAvatar,
        dob: editDob || null,
        blood_group: editBloodGroup || undefined,
        state: editState.trim() || undefined,
        city: editCity.trim() || undefined,
        address: editAddress.trim() || undefined,
      } as any);

      setFullName(editFullName.trim());
      setEmail(editEmail.trim());
      setPhone(cleanPhone);
      setDob(editDob);
      setBloodGroup(editBloodGroup);
      setStateName(editState.trim());
      setCity(editCity.trim());
      setAddress(editAddress.trim());

      const nextUser = {
        ...(user as any),
        ...(updated || {}),
        full_name: editFullName.trim(),
        email: editEmail.trim(),
        mobile_number: cleanPhone,
        blood_group: editBloodGroup,
        state: editState.trim(),
        city: editCity.trim(),
        address: editAddress.trim(),
        dob: editDob,
        avatar: editAvatar,
      };
      setUser(nextUser);
      authStore.updateUserState(nextUser);

      setIsEditPersonalOpen(false);
      showToast('Personal information updated successfully.');
    } catch (err: any) {
      setPersonalError(err?.message || 'Failed to update personal information.');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      if (res?.success) {
        setIsChangePasswordOpen(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showToast('Password updated successfully.');
      }
    } catch (err: any) {
      setPasswordError(err?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const effectiveAvatar = getValidAvatarUrl(user?.avatar) || DEFAULT_AVATAR;
  const roleName = user?.roles?.[0]?.name || user?.account_type || 'User';
  const displayRole = roleName.charAt(0).toUpperCase() + roleName.slice(1).toLowerCase();

  const appId =
    user?.membership_number ||
    (user as any)?.application_number ||
    (user?.id ? `HRSJM-${String(user.id).replace(/\D/g, '').slice(-5).padStart(5, '0')}` : 'HRSJM-00029');

  const appStatus = user?.membership_status || 'Applied';
  const appType = (user as any)?.membership_type || 'Individual Membership';

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 p-4 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2.5 transition-all animate-in fade-in slide-in-from-top-2 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle size={18} className="text-rose-600 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Page Title & Subtitle */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#06294D] leading-tight">
          My Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your personal information and account settings.
        </p>
      </div>

      {/* Profile Summary Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <img
              src={effectiveAvatar}
              alt={fullName}
              className="w-14 h-14 rounded-full object-cover border border-slate-200 shadow-xs"
            />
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
              className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#06294D] text-white flex items-center justify-center border-2 border-white shadow-xs hover:bg-[#0C2340] cursor-pointer transition-colors disabled:opacity-60"
              title="Change profile photo"
              aria-label="Change profile photo"
            >
              <Pencil size={10} />
            </button>
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#06294D] truncate">
              {fullName}
            </h2>
            <p className="text-xs text-slate-500 font-medium">{displayRole}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsStatusModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF9E6] border border-[#FDE68A] hover:bg-[#FEF3C7] text-[#06294D] font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-xs shrink-0"
        >
          <User size={14} className="text-[#06294D]" />
          <span>My Status</span>
          <ChevronRight size={14} className="text-[#06294D]" />
        </button>
      </div>

      {/* Personal Information Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#06294D] text-sm sm:text-base">
            <User size={16} className="text-[#06294D]" />
            <span>Personal Information</span>
          </div>
          <button
            type="button"
            onClick={handleOpenEditPersonal}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
          >
            <Pencil size={11} className="text-slate-500" />
            <span>Edit</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <User size={16} className="text-slate-400 shrink-0" />
              <span>Full Name</span>
            </div>
            <span className="font-bold text-[#06294D] text-right truncate">
              {fullName}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <Mail size={16} className="text-slate-400 shrink-0" />
              <span>Email Address</span>
            </div>
            <span className="font-bold text-[#06294D] text-right truncate">
              {email}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <Phone size={16} className="text-slate-400 shrink-0" />
              <span>Mobile Number</span>
            </div>
            <span className="font-bold text-[#06294D] text-right">
              {phone}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <Calendar size={16} className="text-slate-400 shrink-0" />
              <span>Date of Birth</span>
            </div>
            <span className="font-bold text-[#06294D] text-right">
              {dob}
            </span>
          </div>
        </div>
      </div>

      {/* Security & Password Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#06294D] text-sm sm:text-base">
            <Lock size={16} className="text-[#06294D]" />
            <span>Security & Password</span>
          </div>
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
          >
            <Key size={11} className="text-slate-500" />
            <span>Change</span>
          </button>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-slate-500">
            <KeyRound size={16} className="text-slate-400 shrink-0" />
            <span>Password</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-slate-700 tracking-widest text-sm font-black">
              ••••••••••••
            </span>
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-3 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#06294D] font-bold text-xs cursor-pointer transition-colors"
            >
              Change
            </button>
          </div>
        </div>
      </div>

      {/* Account Details Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#06294D] text-sm sm:text-base">
            <Building size={16} className="text-[#06294D]" />
            <span>Account Details</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <CreditCard size={16} className="text-slate-400 shrink-0" />
              <span>Role</span>
            </div>
            <span className="font-bold text-[#06294D] text-right">
              {displayRole}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span>Account Status</span>
            </div>
            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Active
            </span>
          </div>
        </div>
      </div>

      {/* Application Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-[#06294D] text-sm sm:text-base">
            <BadgeCheck size={16} className="text-[#06294D]" />
            <span>Application Status</span>
          </div>
          <button
            type="button"
            onClick={() => setIsStatusModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
          >
            <Eye size={11} className="text-slate-500" />
            <span>View Details</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <Building size={16} className="text-slate-400 shrink-0" />
              <span>Application Type</span>
            </div>
            <span className="font-bold text-[#06294D] text-right">
              {appType}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <CreditCard size={16} className="text-slate-400 shrink-0" />
              <span>Application ID</span>
            </div>
            <span className="font-mono font-bold text-[#06294D] text-right">
              {appId}
            </span>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-slate-500">
              <Calendar size={16} className="text-slate-400 shrink-0" />
              <span>Status</span>
            </div>
            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              {appStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Account Deletion */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => {
            window.location.href = 'https://hrsjm.org/delete-account';
          }}
          className="w-full py-3 rounded-2xl bg-[#FEF2F2] hover:bg-red-100 border border-[#FCA5A5] text-[#DC2626] font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <Trash2 size={16} />
          <span>Delete Account</span>
        </button>
      </div>

      {/* Modal: Edit Personal Information */}
      {isEditPersonalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 font-bold text-[#06294D]">
                <User size={18} />
                <span>Edit Personal Information</span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditPersonalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePersonal} className="p-5 overflow-y-auto space-y-3.5 text-xs sm:text-sm">
              {personalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {personalError}
                </div>
              )}
              {/* Profile Photo Picker */}
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#FAF7F0] border border-slate-200/80">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-xs bg-slate-200 shrink-0 flex items-center justify-center">
                  {editAvatar ? (
                    <img
                      src={editAvatar}
                      alt={editFullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-bold text-[#06294D]">
                      {(editFullName || 'US').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#06294D]">Profile Photo</p>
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#06294D] text-white text-[11px] font-semibold hover:bg-[#0C2340] cursor-pointer transition-colors"
                    >
                      <Camera size={12} />
                      <span>Change Photo</span>
                    </button>
                    {editAvatar && (
                      <button
                        type="button"
                        onClick={() => setEditAvatar(null)}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                  />
                </div>
                <div>
                  <CalendarDatePicker
                    label="Date of Birth"
                    minAge={18}
                    value={editDob}
                    onChange={(selectedVal) => setEditDob(selectedVal)}
                    placeholder="dd-mm-yyyy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blood Group
                  </label>
                  <select
                    value={editBloodGroup}
                    onChange={(e) => setEditBloodGroup(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D] bg-white"
                  >
                    <option value="">Select Blood Group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State / Chapter
                  </label>
                  <input
                    type="text"
                    value={editState}
                    onChange={(e) => setEditState(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City / District
                </label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permanent Address
                </label>
                <textarea
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Enter full street address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditPersonalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPersonal}
                  className="px-5 py-2 rounded-xl bg-[#07294E] hover:bg-[#0C2340] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Save size={13} />
                  <span>{savingPersonal ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Password */}
      {isChangePasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 font-bold text-[#06294D]">
                <Lock size={18} />
                <span>Change Password</span>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePasswordOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="p-5 space-y-3.5 text-xs sm:text-sm">
              {passwordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {passwordError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current account password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                  />
                  <button
                    type="button"
                    aria-label={showCurrentPass ? 'Hide current password' : 'Show current password'}
                    onClick={() => setShowCurrentPass((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                  />
                  <button
                    type="button"
                    aria-label={showNewPass ? 'Hide new password' : 'Show new password'}
                    onClick={() => setShowNewPass((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#06294D]"
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirmPass((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-5 py-2 rounded-xl bg-[#07294E] hover:bg-[#0C2340] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Key size={13} />
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: My Status / Application Status */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2 font-bold text-[#06294D]">
                <BadgeCheck size={18} className="text-[#06294D]" />
                <span>Application Progress</span>
              </div>
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                    Application ID
                  </p>
                  <p className="font-mono font-black text-sm text-[#06294D] mt-0.5">{appId}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  {appStatus}
                </span>
              </div>

              {/* Progress Steps */}
              <div className="space-y-3 pt-2">
                {(() => {
                  const normStatus = String(appStatus || '').toUpperCase();
                  const isApproved = normStatus === 'APPROVED' || normStatus === 'ACTIVE';
                  const isRejected = normStatus === 'REJECTED';
                  return (
                    <>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          ✓
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-xs">Application Submitted</h4>
                          <p className="text-[11px] text-slate-500">Your profile and application form were received.</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          ✓
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-xs">Document Verification</h4>
                          <p className="text-[11px] text-slate-500">Identity and contact details submitted for verification.</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div
                          className={`w-6 h-6 rounded-full text-white flex items-center justify-center font-bold text-xs shrink-0 ${
                            isApproved ? 'bg-emerald-500' : isRejected ? 'bg-red-500' : 'bg-amber-500'
                          }`}
                        >
                          {isApproved ? '✓' : isRejected ? '✕' : '●'}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-xs">
                            {isApproved ? 'Verification Completed' : isRejected ? 'Application Rejected' : 'Under Review'}
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            {isApproved
                              ? 'Secretariat review approved.'
                              : isRejected
                              ? 'Your application was not approved. Please check remarks or re-apply.'
                              : 'Secretariat review is in progress.'}
                          </p>
                        </div>
                      </div>

                      <div className={`flex items-start gap-3 ${isApproved ? '' : 'opacity-50'}`}>
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isApproved ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isApproved ? '✓' : '4'}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-xs">Approved & Active</h4>
                          <p className="text-[11px] text-slate-500">Official membership badge & digital ID card issuance.</p>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsStatusModalOpen(false);
                    navigate('/membership');
                  }}
                  className="text-xs font-bold text-[#06294D] hover:underline cursor-pointer"
                >
                  View Membership Programs →
                </button>
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#07294E] text-white font-bold text-xs cursor-pointer hover:bg-[#0C2340]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
