import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IdCard,
  KeyRound,
  CheckCircle2,
  Lock,
  Download,
  Printer,
  ChevronRight,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { useProfile, profileStore } from '../store/profileStore';
import { ProfileSummaryCard } from '../components/ProfileSummaryCard';
import { PersonalInfoCard } from '../components/PersonalInfoCard';
import { AdminDetailsCard } from '../components/AdminDetailsCard';
import { IdCardSvgPreview } from '../components/IdCardSvgPreview';
import { EditPersonalInfoModal } from '../components/EditPersonalInfoModal';
import { EditAdminDetailsModal } from '../components/EditAdminDetailsModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { AvatarPickerModal } from '../components/AvatarPickerModal';
import { profileService } from '../services/profileService';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    profile,
    stagedMessage,
    updatePersonalInfo,
    updateAdminDetails,
    updateAvatar,
    changePassword,
    consumeStagedMessage,
  } = useProfile();

  const [editPersonalOpen, setEditPersonalOpen] = useState(false);
  const [editAdminOpen, setEditAdminOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  useEffect(() => {
    profileStore.refreshProfile().catch(() => {});
  }, []);

  // Consume toast if active
  const toastText = stagedMessage;
  const handleDismissToast = () => {
    consumeStagedMessage();
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto min-w-0 box-border overflow-x-hidden p-0 sm:p-2 md:p-4 pb-12">
      {/* Toast Alert Banner */}
      {toastText && (
        <div style={styles.toastBanner}>
          <div style={styles.toastContent}>
            <CheckCircle2 size={16} color="#059669" />
            <span>{toastText}</span>
          </div>
          <button type="button" onClick={handleDismissToast} style={styles.toastDismiss}>
            ✕
          </button>
        </div>
      )}

      {/* Breadcrumb & Page Header */}
      <div className="mb-6 w-full min-w-0">
        <div style={styles.breadcrumb}>
          <span style={styles.breadcrumbLink} onClick={() => navigate('/admin/dashboard')}>
            Dashboard
          </span>
          <ChevronRight size={13} color="#94A3B8" />
          <span style={styles.breadcrumbActive}>My Profile & ID Card</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full min-w-0">
          <div className="min-w-0">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#011F39] m-0 tracking-tight">
              My Profile & ID Card
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 m-0 mt-1 max-w-2xl">
              Manage your personal credentials, administrative governance role, and official digital ID card.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => navigate('/admin/profile/id-card')}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#06294D] text-xs sm:text-sm font-semibold shadow-xs cursor-pointer transition-colors"
            >
              <IdCard size={15} color="#06294D" />
              <span>Full ID Card View</span>
              <ExternalLink size={12} color="#64748B" />
            </button>
            <button
              type="button"
              onClick={() => profileService.printIdCard(profile)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAD465] hover:bg-[#e9bf36] text-[#011F39] text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
            >
              <Printer size={15} color="#011F39" />
              <span>Print Badge</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Admin Summary Card */}
      <ProfileSummaryCard
        profile={profile}
        onChangeAvatar={() => setAvatarPickerOpen(true)}
        onViewIdCard={() => navigate('/admin/profile/id-card')}
        onChangePassword={() => setChangePasswordOpen(true)}
        onEditPersonal={() => setEditPersonalOpen(true)}
      />

      {/* Two Column Layout: Info Cards on Left, Official ID Card on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start w-full min-w-0">
        <div className="xl:col-span-7 2xl:col-span-8 flex flex-col gap-6 w-full min-w-0">
          {/* Personal Information */}
          <PersonalInfoCard
            profile={profile}
            onEdit={() => setEditPersonalOpen(true)}
          />

          {/* Admin & Governance Details */}
          <AdminDetailsCard
            profile={profile}
            onEdit={() => setEditAdminOpen(true)}
          />

          {/* Security & Credentials Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 w-full min-w-0 box-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <div style={styles.iconWrap} className="shrink-0">
                  <Lock size={18} color="#06294D" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#011F39] m-0">Security & Credentials</h2>
                  <p className="text-xs text-slate-500 m-0 mt-0.5">
                    Authentication security, password management, and authorized session privileges.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setChangePasswordOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-300 text-[#06294D] text-xs font-semibold cursor-pointer transition-colors self-start sm:self-auto shrink-0"
              >
                <KeyRound size={14} color="#06294D" />
                <span>Change Password</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 w-full min-w-0">
              <div className="flex flex-col gap-1 min-w-0">
                <span style={styles.securityLabel}>Account Password</span>
                <span style={styles.securityVal}>••••••••••••</span>
                <span style={styles.securityNote}>Last updated 3 months ago</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span style={styles.securityLabel}>Two-Factor Authentication</span>
                <div style={styles.pillGreen}>
                  <CheckCircle2 size={12} color="#059669" />
                  <span>Enforced by Trust Policy</span>
                </div>
                <span style={styles.securityNote}>SMS & Email OTP Enabled</span>
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <span style={styles.securityLabel}>Active Role Permissions</span>
                <span style={{ ...styles.securityVal, color: '#06294D', fontWeight: 700 }} className="break-words">
                  Full Central Administrator
                </span>
                <span style={styles.securityNote}>Unrestricted dashboard access</span>
              </div>
            </div>
          </div>

          {/* Account Management */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 w-full min-w-0 box-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] flex items-center justify-center shrink-0">
                  <Trash2 size={18} color="#DC2626" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#011F39] m-0">Account Management</h2>
                  <p className="text-xs text-slate-500 m-0 mt-0.5">
                    Permanently request deletion of your HRSJM account.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  window.location.href = 'https://hrsjm.org/delete-account';
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FEF2F2] hover:bg-red-100 border border-[#FCA5A5] text-[#DC2626] text-xs sm:text-sm font-bold cursor-pointer transition-colors self-start sm:self-auto shrink-0"
              >
                <Trash2 size={15} color="#DC2626" />
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: ID Card Preview Card */}
        <div className="xl:col-span-5 2xl:col-span-4 flex flex-col gap-6 w-full min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col items-center w-full min-w-0 box-border">
            <div className="w-full text-center mb-5 min-w-0">
              <div className="flex flex-col items-center min-w-0">
                <h2 className="text-base font-bold text-[#011F39] m-0">Official Digital ID Card</h2>
                <p className="text-xs text-slate-500 m-0 mt-1 max-w-sm">
                  Standard government-compliant trust identity badge with QR verification.
                </p>
              </div>
            </div>

            <div className="w-full flex justify-center mb-5 min-w-0 overflow-hidden">
              <IdCardSvgPreview profile={profile} interactive={true} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-[440px]">
              <button
                type="button"
                onClick={() => navigate('/admin/profile/id-card')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#06294D] text-xs font-semibold cursor-pointer transition-colors w-full"
              >
                <IdCard size={14} color="#06294D" />
                <span>Open Dedicated View</span>
              </button>

              <button
                type="button"
                onClick={() => profileService.printIdCard(profile)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#FAD465] hover:bg-[#e9bf36] text-[#011F39] text-xs font-bold shadow-xs cursor-pointer transition-colors w-full"
              >
                <Download size={14} color="#011F39" />
                <span>Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Personal Info Modal */}
      <EditPersonalInfoModal
        isOpen={editPersonalOpen}
        onClose={() => setEditPersonalOpen(false)}
        profile={profile}
        onSave={updatePersonalInfo}
      />

      {/* Edit Admin Details Modal */}
      <EditAdminDetailsModal
        isOpen={editAdminOpen}
        onClose={() => setEditAdminOpen(false)}
        profile={profile}
        onSave={updateAdminDetails}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSave={changePassword}
      />

      {/* Avatar Picker Modal */}
      <AvatarPickerModal
        isOpen={avatarPickerOpen}
        onClose={() => setAvatarPickerOpen(false)}
        currentAvatar={profile.avatar}
        onSelectAvatar={updateAvatar}
      />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  toastBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px',
    backgroundColor: '#ECFDF5',
    border: '1px solid #A7F3D0',
    color: '#065F46',
    padding: '12px 18px',
    borderRadius: '10px',
    marginBottom: '20px',
    boxShadow: '0 2px 6px rgba(5, 150, 105, 0.1)',
  },
  toastContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '13.5px',
    fontWeight: 600,
  },
  toastDismiss: {
    background: 'none',
    border: 'none',
    color: '#065F46',
    cursor: 'pointer',
    fontSize: '14px',
    padding: '2px 6px',
  },
  breadcrumb: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12.5px',
    color: '#64748B',
    marginBottom: '10px',
  },
  breadcrumbLink: {
    cursor: 'pointer',
    color: '#06294D',
    fontWeight: 500,
  },
  breadcrumbActive: {
    color: '#0F172A',
    fontWeight: 600,
  },
  iconWrap: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: '#F0F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityLabel: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  securityVal: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#0F172A',
  },
  securityNote: {
    fontSize: '11px',
    color: '#94A3B8',
  },
  pillGreen: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#ECFDF5',
    color: '#065F46',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '12px',
    width: 'fit-content',
    marginTop: '2px',
  },
};
