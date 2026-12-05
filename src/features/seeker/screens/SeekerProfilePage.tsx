import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Camera,
  FileText,
  Building2,
  Check,
  BadgeCheck,
  CreditCard,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { useAuth, executeSignOut } from '../../auth/store/authStore';
import { authService } from '../../auth/services/authService';

export const SeekerProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateUserState } = useAuth();

  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'ADDRESS' | 'DOCS' | 'SECURITY'>('PERSONAL');

  // Form states - Personal
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.mobile_number || '');
  const [bloodGroup, setBloodGroup] = useState((user as any)?.blood_group || '');
  const [occupation, setOccupation] = useState((user as any)?.occupation || '');
  const [guardianName, setGuardianName] = useState((user as any)?.father_name || '');

  // Form states - Address
  const [addressLine, setAddressLine] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [pincode, setPincode] = useState(user?.pincode || '400050');

  // Security password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Profile save feedback
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const seekerId = user?.id
    ? `SEEK-2026-${user.id.replace(/\D/g, '').slice(-4) || '8804'}`
    : 'SEEK-2026-8804';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    try {
      const dup = await authService.checkDuplicates({
        email: email.trim(),
        exclude_user_id: user?.id,
      });
      if (dup?.email_taken) {
        setSaveError(dup.email_message || 'Email address is already registered to another user.');
        return;
      }

      await authService.updateMe({
        full_name: fullName.trim(),
        email: email.trim(),
        ...(cleanPhone.length === 10 ? { mobile_number: cleanPhone } : {}),
        address: addressLine,
        city,
        state: stateName,
        pincode,
      });

      updateUserState({
        full_name: fullName.trim(),
        email: email.trim(),
        ...(cleanPhone.length === 10 ? { mobile_number: cleanPhone } : {}),
        address: addressLine,
        city,
        state: stateName,
        pincode,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to update profile. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err?.message || 'Failed to update password. Please check your current password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSignOut = async () => {
    await executeSignOut(navigate);
  };

  return (
    <div className="space-y-4 sm:space-y-6 font-sans pb-24 lg:pb-12">
      {/* 1. Signature Member-Style Profile Header Card */}
      <div className="bg-gradient-to-r from-[#011F39] via-[#06294D] to-[#011F39] text-white p-4 sm:p-6 md:p-8 rounded-2xl shadow-md border border-[#FAD465]/30 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6 text-center md:text-left">
          {/* Avatar with Camera Overlay */}
          <div className="relative group shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border-2 border-[#FAD465] shadow-lg bg-slate-800 flex items-center justify-center">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#06294D] text-[#FAD465] font-black text-3xl flex items-center justify-center">
                  {fullName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <button
              type="button"
              className="absolute -bottom-2 -right-2 p-2 bg-[#FAD465] hover:bg-[#E9B82E] text-[#06294D] rounded-xl shadow-md transition-transform group-hover:scale-105 cursor-pointer"
              title="Change Profile Photo"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Seeker / Beneficiary Metadata */}
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="font-mono text-xs font-bold text-[#FAD465] bg-white/10 px-2.5 py-0.5 rounded border border-[#FAD465]/30">
                {seekerId}
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5" /> Verified Beneficiary
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold font-['Playfair_Display',Georgia,serif] tracking-tight text-white !text-white" style={{ color: '#FFFFFF' }}>
              {fullName}
            </h1>

            <p className="text-xs md:text-sm text-slate-200">
              Registered Beneficiary • Humanitarian Aid &amp; Social Welfare Portal
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-300 pt-1">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-[#FAD465]" /> {city} Chapter, {stateName}
              </span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#FAD465]" /> +91 {phone}
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-[#FAD465]" /> {email}
              </span>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-3">
              <Link
                to="/seeker/profile/id-card"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAD465] hover:bg-[#E9B82E] text-[#06294D] text-xs font-bold rounded-xl shadow-xs transition"
              >
                <CreditCard size={14} />
                <span>View Digital Seeker ID</span>
              </Link>

              <button
                type="button"
                onClick={() => setActiveTab('SECURITY')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition cursor-pointer"
              >
                <Lock size={14} />
                <span>Change Password</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold rounded-xl border border-rose-500/30 transition cursor-pointer"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Tabs Bar (2x2 compact grid on mobile, inline on desktop) */}
      <div className="bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 shadow-xs grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('PERSONAL')}
          className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0 ${
            activeTab === 'PERSONAL'
              ? 'bg-[#06294D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Personal Identity</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ADDRESS')}
          className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0 ${
            activeTab === 'ADDRESS'
              ? 'bg-[#06294D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Address Details</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('DOCS')}
          className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0 ${
            activeTab === 'DOCS'
              ? 'bg-[#06294D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">KYC Documents</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SECURITY')}
          className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0 ${
            activeTab === 'SECURITY'
              ? 'bg-[#06294D] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Security</span>
        </button>
      </div>

      {/* Save Toast Feedback */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Profile details updated successfully! All active sessions synchronized.</span>
        </div>
      )}
      {saveError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <span>{saveError}</span>
        </div>
      )}

      {/* 3. Tab Panels Container */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200/80 shadow-xs">
        {/* Tab 1: Personal & Family Identity */}
        {activeTab === 'PERSONAL' && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#06294D]">
                Personal &amp; Family Identity
              </h2>
              <p className="text-xs text-slate-500">
                Update your registered contact and statutory beneficiary record.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Full Legal Name (As on Aadhaar) *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Father / Guardian / Spouse Name
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Registered Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Blood Group
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Occupation / Livelihood Status
                </label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-[#06294D] hover:bg-[#083a6b] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Address & Residential Details */}
        {activeTab === 'ADDRESS' && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#06294D]">
                Residential Address &amp; Jurisdiction
              </h2>
              <p className="text-xs text-slate-500">
                Official verified address for field visit and aid dispatch.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Street / Locality Address Line *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  City / District *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  State / UT *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Postal PIN Code *
                </label>
                <input
                  type="text"
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Assigned Welfare Chapter
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${city} District Chapter, HRSJM`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 font-bold text-slate-600 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-[#06294D] hover:bg-[#083a6b] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                {isSaving ? 'Updating...' : 'Update Address Details'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: KYC & Welfare Documents */}
        {activeTab === 'DOCS' && (
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#06294D]">
                Accredited KYC &amp; Verification Documents
              </h2>
              <p className="text-xs text-slate-500">
                Official documents verified during beneficiary intake and aid eligibility screening.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1 */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Aadhaar / ID Card
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <Check className="w-3 h-3" /> VERIFIED
                  </span>
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-800 truncate">Resident Identity Card</p>
                  <p className="text-[11px] text-slate-400 font-mono">UIDAI-XXXX-XXXX-9021.pdf</p>
                  <p className="text-[10px] text-slate-400">Verified by State Welfare Secretariat</p>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">1.2 MB</span>
                  <span className="font-bold text-[#06294D] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Encrypted Vault
                  </span>
                </div>
              </div>

              {/* Card 2 */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Income / Ration Proof
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <Check className="w-3 h-3" /> VERIFIED
                  </span>
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-800 truncate">Ration Card / Income Certificate</p>
                  <p className="text-[11px] text-slate-400 font-mono">RC-BPL-MH-400050.pdf</p>
                  <p className="text-[10px] text-slate-400">Validated under BPL / EWS Criteria</p>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">850 KB</span>
                  <span className="font-bold text-[#06294D] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Encrypted Vault
                  </span>
                </div>
              </div>

              {/* Card 3 */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Medical &amp; Hardship Proof
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <Check className="w-3 h-3" /> VERIFIED
                  </span>
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-800 truncate">Hospital Medical Assessment</p>
                  <p className="text-[11px] text-slate-400 font-mono">MED-GOVT-HOSP-2026.pdf</p>
                  <p className="text-[10px] text-slate-400">Accredited by District Health Board</p>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">2.1 MB</span>
                  <span className="font-bold text-[#06294D] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Encrypted Vault
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Security & Password */}
        {activeTab === 'SECURITY' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-lg">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-[#06294D]">
                Account Security &amp; Credentials
              </h2>
              <p className="text-xs text-slate-500">
                Update your login password and manage credential authentication.
              </p>
            </div>

            {passwordSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Password updated successfully!</span>
              </div>
            )}

            {passwordError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  New Password (Min 6 characters) *
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-[#06294D]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="px-6 py-2.5 rounded-xl bg-[#06294D] hover:bg-[#083a6b] text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
