import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Bell,
  ShieldCheck,
  Wrench,
  Download,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import type { SettingsTabId } from '../types/settings.types';
import { GeneralSettingsTab } from '../components/GeneralSettingsTab';
import { NotificationPreferencesTab } from '../components/NotificationPreferencesTab';
import { SecuritySettingsTab } from '../components/SecuritySettingsTab';
import { SystemMaintenanceTab } from '../components/SystemMaintenanceTab';
import { MaintenanceConfirmModal } from '../components/MaintenanceConfirmModal';
import { ClearCacheModal } from '../components/ClearCacheModal';
import { settingsService } from '../services/settingsService';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    settings,
    savedMessage,
    isLoading,
    isSaving,
    loadSettings,
    updateOrganization,
    updateNotifications,
    updateSecurity,
    updateSystem,
    resetToDefaults,
    dismissSavedMessage,
  } = useSettingsStore();

  const [activeTab, setActiveTab] = useState<SettingsTabId>('GENERAL');
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [clearCacheModalOpen, setClearCacheModalOpen] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const handleToggleMaintenance = () => {
    updateSystem({ maintenanceMode: !settings.system.maintenanceMode });
  };

  const handleConfirmClearCache = () => {
    settingsService.clearCache();
    window.location.reload();
  };

  return (
    <div className="w-full max-w-7xl mx-auto min-w-0 box-border overflow-x-hidden space-y-5 sm:space-y-6 pb-12">
      {/* Toast Alert Banner */}
      {savedMessage && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl shadow-xs w-full min-w-0">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold min-w-0">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span className="truncate">{savedMessage}</span>
          </div>
          <button
            type="button"
            onClick={dismissSavedMessage}
            className="text-emerald-700 hover:text-emerald-900 font-bold p-1 cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header & Breadcrumb */}
      <div className="space-y-2 w-full min-w-0">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap min-w-0 mb-1">
          <span
            onClick={() => navigate('/admin/dashboard')}
            className="hover:text-[#011F39] font-medium transition-colors cursor-pointer"
          >
            Dashboard
          </span>
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <span className="text-slate-900 font-semibold truncate">Settings</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 w-full min-w-0">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold font-serif text-[#011F39] truncate">
              Settings
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 break-words">
              Configure statutory organization credentials, notification dispatches, security policies, and cluster maintenance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0 self-start sm:self-auto">
            {isLoading && (
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                <Loader2 size={14} className="animate-spin text-[#011F39]" />
                <span>Syncing DB...</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => settingsService.exportBackup()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Export all configurations as JSON"
            >
              <Download size={14} className="text-[#011F39]" />
              <span>Export Backup</span>
            </button>

            <button
              type="button"
              onClick={resetToDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Reset all settings to default values"
            >
              <RotateCcw size={14} className="text-slate-500" />
              <span>Defaults</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation Bar (Scrollable on mobile) */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full min-w-0 touch-pan-x pb-1"
        style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('GENERAL')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
            activeTab === 'GENERAL'
              ? 'bg-[#011F39] text-[#FAD465] border-[#011F39] shadow-xs font-bold'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Building2 size={15} className={activeTab === 'GENERAL' ? 'text-[#FAD465]' : 'text-slate-500'} />
          <span>Organization & Legal</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('NOTIFICATIONS')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
            activeTab === 'NOTIFICATIONS'
              ? 'bg-[#011F39] text-[#FAD465] border-[#011F39] shadow-xs font-bold'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Bell size={15} className={activeTab === 'NOTIFICATIONS' ? 'text-[#FAD465]' : 'text-slate-500'} />
          <span>Notifications & Dispatch</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SECURITY')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
            activeTab === 'SECURITY'
              ? 'bg-[#011F39] text-[#FAD465] border-[#011F39] shadow-xs font-bold'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck size={15} className={activeTab === 'SECURITY' ? 'text-[#FAD465]' : 'text-slate-500'} />
          <span>Security & Authentication</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SYSTEM')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
            activeTab === 'SYSTEM'
              ? 'bg-[#011F39] text-[#FAD465] border-[#011F39] shadow-xs font-bold'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Wrench size={15} className={activeTab === 'SYSTEM' ? 'text-[#FAD465]' : 'text-slate-500'} />
          <span>System & Maintenance</span>
        </button>
      </div>

      {/* Active Tab Content */}
      <div className="w-full min-w-0">
        {activeTab === 'GENERAL' && (
          <GeneralSettingsTab
            organization={settings.organization}
            onSave={updateOrganization}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'NOTIFICATIONS' && (
          <NotificationPreferencesTab
            notifications={settings.notifications}
            onUpdate={updateNotifications}
          />
        )}

        {activeTab === 'SECURITY' && (
          <SecuritySettingsTab
            security={settings.security}
            onUpdate={updateSecurity}
          />
        )}

        {activeTab === 'SYSTEM' && (
          <SystemMaintenanceTab
            system={settings.system}
            onUpdate={updateSystem}
            onOpenMaintenanceModal={() => setMaintenanceModalOpen(true)}
            onOpenClearCacheModal={() => setClearCacheModalOpen(true)}
          />
        )}
      </div>

      {/* Confirmation Modals */}
      <MaintenanceConfirmModal
        isOpen={maintenanceModalOpen}
        onClose={() => setMaintenanceModalOpen(false)}
        onConfirm={handleToggleMaintenance}
        isCurrentlyEnabled={settings.system.maintenanceMode}
      />

      <ClearCacheModal
        isOpen={clearCacheModalOpen}
        onClose={() => setClearCacheModalOpen(false)}
        onConfirm={handleConfirmClearCache}
      />
    </div>
  );
};

