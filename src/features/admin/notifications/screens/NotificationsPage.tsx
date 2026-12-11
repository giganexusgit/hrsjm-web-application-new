import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Radio, Bell, BellRing, AlertTriangle } from 'lucide-react';
import { useNotificationsStore } from '../store/notificationsStore';
import { pushNotificationService, type PushPermissionState } from '../services/pushNotificationService';
import { NotificationsStatsCards } from '../components/NotificationsStatsCards';
import {
  NotificationsFilterTabs,
  type MainTabType,
  type InboxSubTab,
} from '../components/NotificationsFilterTabs';
import { NotificationsSearchBar } from '../components/NotificationsSearchBar';
import { NotificationRow } from '../components/NotificationRow';
import { NotificationDetailsModal } from '../components/NotificationDetailsModal';
import { CreateBroadcastModal } from '../components/CreateBroadcastModal';
import { BroadcastsTable } from '../components/BroadcastsTable';
import type { NotificationItem } from '../types/notifications.types';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    notifications,
    broadcasts,
    unreadCount,
    stats,
    markRead,
    markAllRead,
    deleteNotification,
    createBroadcast,
    refreshLiveNotifications,
  } = useNotificationsStore();

  const [pushPermission, setPushPermission] = useState<PushPermissionState>(() =>
    pushNotificationService.getPermission()
  );

  useEffect(() => {
    refreshLiveNotifications();
  }, []);

  const handleRequestPush = async () => {
    const res = await pushNotificationService.requestPermission();
    setPushPermission(res);
  };

  const [mainTab, setMainTab] = useState<MainTabType>('INBOX');
  const [inboxTab, setInboxTab] = useState<InboxSubTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Modals state
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [createBroadcastOpen, setCreateBroadcastOpen] = useState(false);

  // Filter inbox notifications based on active tab, search query, priority
  const filteredNotifications = notifications.filter((item) => {
    // 1. Sub-tab filter
    if (inboxTab === 'UNREAD' && item.is_read) return false;
    if (inboxTab === 'APPLICATIONS' && item.notification.category !== 'APPLICATION') return false;
    if (inboxTab === 'SUPPORT' && item.notification.category !== 'SUPPORT') return false;
    if (inboxTab === 'FINANCE' && item.notification.category !== 'DONATION') return false;

    // 2. Priority filter
    if (priorityFilter !== 'ALL' && item.notification.priority !== priorityFilter) return false;

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const titleMatch = item.notification.title.toLowerCase().includes(q);
      const bodyMatch = item.notification.body.toLowerCase().includes(q);
      if (!titleMatch && !bodyMatch) return false;
    }

    return true;
  });

  const handleOpenNotification = (item: NotificationItem) => {
    // Mark as read automatically
    markRead(item.recipient_id);
    setSelectedNotification(item);
  };

  return (
    <div className="w-full max-w-7xl mx-auto min-w-0 box-border overflow-x-hidden space-y-5 sm:space-y-6 pb-12">
      {/* Header & Breadcrumb */}
      <div className="space-y-2 w-full min-w-0">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="hover:text-[#011F39] font-medium transition-colors cursor-pointer"
          >
            Dashboard
          </button>
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <span className="text-slate-900 font-semibold truncate">Notifications & Announcements</span>
        </div>

        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 w-full min-w-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#FFF9E6] text-[#011F39] border border-[#FDE68A] mb-2 tracking-wide uppercase max-w-full">
              <Bell size={12} className="text-[#B45309] shrink-0" />
              <span className="truncate">Central Dispatch & System Notifications</span>
            </div>
            <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-[#011F39] truncate">
              Notification Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 break-words">
              Monitor real-time system alerts, member applications, grievance tickets, and broadcast central circulars.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setCreateBroadcastOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#011F39] hover:bg-[#022c50] text-[#FAD465] shadow-xs transition-colors cursor-pointer"
            >
              <BellRing size={14} strokeWidth={2.5} />
              <span>Push Notification</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateBroadcastOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#FAD465] hover:bg-[#e9bf36] text-[#011F39] shadow-xs transition-colors cursor-pointer"
            >
              <Radio size={14} strokeWidth={2.5} />
              <span>Broadcast Announcement</span>
            </button>
          </div>
        </div>
      </div>

      {/* Push Notification Permission & Status Banner */}
      <div className="rounded-xl border shadow-xs overflow-hidden transition-all w-full min-w-0">
        {pushPermission === 'granted' ? (
          <></>
        ) : pushPermission === 'denied' ? (
          <div className="bg-amber-50 border-amber-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 w-full min-w-0">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="p-2 bg-amber-100 rounded-lg text-amber-700 shrink-0 mt-0.5 sm:mt-0">
                <AlertTriangle size={18} />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-sm block truncate">Push Notifications Blocked in Browser</span>
                <p className="text-xs text-amber-700 break-words mt-0.5">
                  To receive real-time desktop alerts, click the <strong>(i)</strong> or site info icon next to <code>localhost:5173</code> in your browser address bar and switch Notifications to <strong>Allow</strong>.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#011F39] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white w-full min-w-0">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="p-2 bg-white/10 text-[#FAD465] rounded-lg shrink-0 mt-0.5 sm:mt-0">
                <Bell size={18} />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-sm text-[#FAD465] block truncate">Enable Desktop Push Notifications</span>
                <p className="text-xs text-slate-300 break-words mt-0.5">
                  Connect real-time browser desktop push notifications to get alerted instantly on incoming donations and applications.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestPush}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAD465] hover:bg-[#ffe58f] text-[#011F39] text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto shrink-0"
            >
              <BellRing size={14} />
              <span>Allow Notifications</span>
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards (Balanced 4-column grid) */}
      <NotificationsStatsCards stats={stats} />

      {/* Module Navigation Tabs */}
      <NotificationsFilterTabs
        mainTab={mainTab}
        onSelectMainTab={setMainTab}
        inboxTab={inboxTab}
        onSelectInboxTab={setInboxTab}
        unreadCount={unreadCount}
      />

      {/* Search Bar & Actions */}
      <NotificationsSearchBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        onMarkAllRead={markAllRead}
        unreadCount={unreadCount}
        isBroadcastView={mainTab === 'BROADCASTS'}
        totalFilteredCount={
          mainTab === 'INBOX' ? filteredNotifications.length : broadcasts.length
        }
      />

      {/* Main View Area */}
      {mainTab === 'INBOX' ? (
        <div className="space-y-3">
          {filteredNotifications.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <Bell size={28} className="text-slate-400" />
              </div>
              <h4 className="font-serif font-bold text-lg text-slate-800 mb-1">
                {inboxTab === 'UNREAD' ? 'You are all caught up!' : 'No Notifications Found'}
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                {inboxTab === 'UNREAD'
                  ? 'There are no pending unread notifications in your inbox.'
                  : 'No alerts match your current filter criteria.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <NotificationRow
                key={item.recipient_id}
                item={item}
                onOpen={handleOpenNotification}
                onDelete={deleteNotification}
              />
            ))
          )}
        </div>
      ) : (
        <BroadcastsTable
          broadcasts={broadcasts}
          searchQuery={searchQuery}
        />
      )}

      {/* Notification Details Modal */}
      <NotificationDetailsModal
        item={selectedNotification}
        onClose={() => setSelectedNotification(null)}
      />

      {/* Create Broadcast Modal */}
      <CreateBroadcastModal
        isOpen={createBroadcastOpen}
        onClose={() => setCreateBroadcastOpen(false)}
        onSubmit={createBroadcast}
      />
    </div>
  );
};
