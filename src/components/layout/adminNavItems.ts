import type { LucideIcon } from 'lucide-react';
import {
  House,
  Users,
  FileText,
  UserCheck,
  HeartHandshake,
  MessageSquare,
  Calendar,
  Newspaper,
  BookOpen,
  Scale,
  Award,
  ShieldAlert,
  Receipt,
  ArrowDownToLine,
  Briefcase,
  BarChart3,
  Gift,
  IdCard,
  Bell,
  Settings,
} from 'lucide-react';

export interface AdminNavItem {
  id: string;
  title: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
}

export interface AdminNavGroup {
  groupTitle: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    groupTitle: 'MAIN NAVIGATION',
    items: [
      { id: 'dashboard', title: 'Dashboard', path: '/admin/dashboard', icon: House },
      { id: 'membership_applications', title: 'Membership', path: '/admin/membership-applications', icon: FileText },
      { id: 'members', title: 'Members', path: '/admin/members', icon: UserCheck },
      { id: 'assistance', title: 'Beneficiaries', path: '/admin/assistance', icon: HeartHandshake },
      { id: 'complaints', title: 'Complaints', path: '/admin/support', icon: MessageSquare },
      { id: 'petitions', title: 'Petitions', path: '/admin/petitions', icon: FileText },
    ],
  },
  {
    groupTitle: 'USER MODULE',
    items: [
      { id: 'all_users', title: 'Users', path: '/admin/all-users', icon: Users },
    ],
  },
  {
    groupTitle: 'CONTENT & MEDIA',
    items: [
      { id: 'events', title: 'Events', path: '/admin/events', icon: Calendar },
      { id: 'news', title: 'News', path: '/admin/news', icon: Newspaper },
      { id: 'blogs', title: 'Blogs', path: '/admin/blogs', icon: BookOpen },
      { id: 'rights', title: 'Know Your Rights', path: '/admin/rights', icon: Scale },
      { id: 'success_stories', title: 'Success Stories', path: '/admin/success-stories', icon: Award },
      { id: 'whistleblower_desk', title: 'Whistleblower Desk', path: '/admin/whistleblower-desk', icon: ShieldAlert },
      { id: 'comments', title: 'Comments', path: '/admin/comments', icon: MessageSquare },
    ],
  },
  {
    groupTitle: 'FINANCE & ACCOUNTS',
    items: [
      { id: 'expenses', title: 'Payments', path: '/admin/expenses', icon: Receipt },
      { id: 'receipts', title: 'Receipts', path: '/admin/receipts', icon: ArrowDownToLine },
      { id: 'accounting', title: 'Accounting & Ledger', path: '/admin/accounting', icon: Briefcase },
      { id: 'reports', title: 'Reports', path: '/admin/reports', icon: BarChart3 },
      { id: 'donations', title: 'Donations', path: '/admin/donations', icon: Gift },
    ],
  },
  {
    groupTitle: 'PLATFORM & SYSTEM',
    items: [
      { id: 'profile', title: 'My Profile', path: '/admin/profile', icon: IdCard },
      { id: 'notifications', title: 'Notifications', path: '/admin/notifications', icon: Bell, badge: '3' },
      { id: 'settings', title: 'Settings', path: '/admin/settings', icon: Settings },
    ],
  },
];
