import type React from 'react';
import { useState, useMemo, useSyncExternalStore, useEffect } from 'react';
import {
  UserCheck,
  UserPlus,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  IdCard,
  Eye,
  Edit,
} from 'lucide-react';
import { MemberStatusBadge } from '../components/MemberStatusBadge';
import { getInitials, getValidAvatarUrl } from '@/utils/avatar';
import type {
  Member,
  MemberFilterTab,
  MemberSortOption,
  MembershipCategoryItem,
} from '../types/members.types';
import { membersStore, isExpiringSoon } from '../store/membersStore';
import { STANDARD_MEMBERSHIP_CATEGORIES } from '../data/membersFixtures';
import { membersService } from '../services/membersService';
import { MembersStatsCards } from '../components/MembersStatsCards';
import { MemberStatusTabs } from '../components/MemberStatusTabs';
import { MemberSearchBar } from '../components/MemberSearchBar';
import { MemberRow } from '../components/MemberRow';
import { MemberProfileModal } from '../components/MemberProfileModal';
import { MemberIdCardModal } from '../components/MemberIdCardModal';
import { AddMemberModal } from '../components/AddMemberModal';
import { EditMemberModal } from '../components/EditMemberModal';
import {
  MemberConfirmationModal,
  type ConfirmationType,
} from '../components/MemberConfirmationModal';
import { MemberFilterModal } from '../components/MemberFilterModal';
import { ApplicationPrintModal } from '@/features/admin/applications/components/ApplicationPrintModal';
import { getMemberIdCardPrintFields } from '../utils/idCardPrintHelper';
import { resolveApplicationForMember } from '@/features/admin/applications/utils/resolveApplication';
import type { MembershipApplicationItem } from '@/features/admin/applications/types/applications.types';

export const MembersListPage: React.FC = () => {
  // Reactive state from membersStore
  const storeSnapshot = useSyncExternalStore(
    membersStore.subscribe,
    membersStore.getSnapshot
  );
  const members = storeSnapshot.members;

  // Filter & Search states
  const [selectedTab, setSelectedTab] = useState<MemberFilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortOption, setSortOption] = useState<MemberSortOption>('default');
  const [categories, setCategories] = useState<MembershipCategoryItem[]>(STANDARD_MEMBERSHIP_CATEGORIES);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals state
  const [profileModalMember, setProfileModalMember] = useState<Member | null>(null);
  const [idCardModalMember, setIdCardModalMember] = useState<Member | null>(null);
  const [editModalMember, setEditModalMember] = useState<Member | null>(null);
  const [printApplication, setPrintApplication] = useState<MembershipApplicationItem | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [confirmationModal, setConfirmationModal] = useState<{
    visible: boolean;
    type: ConfirmationType;
    member: Member | null;
  }>({
    visible: false,
    type: 'TOGGLE_STATUS',
    member: null,
  });

  // Load backend categories & members on mount
  useEffect(() => {
    membersService.getCategories().then((cats) => {
      if (Array.isArray(cats) && cats.length > 0) {
        setCategories(cats);
      }
    });
    membersStore.fetchMembers();
  }, []);

  useEffect(() => {
    if (!successBanner) return;
    const timer = window.setTimeout(() => setSuccessBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successBanner]);

  // Compute live statistics (prefer backend aggregate stats when available)
  const stats = useMemo(() => {
    if (storeSnapshot.stats && storeSnapshot.stats.total >= members.length) {
      return storeSnapshot.stats;
    }

    let active = 0;
    let expiringSoon = 0;
    let inactive = 0;
    let pending = 0;

    for (const m of members) {
      if (m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON') {
        active++;
        if (isExpiringSoon(m.validTill)) expiringSoon++;
      } else if (m.status === 'INACTIVE') {
        inactive++;
      } else if (m.status === 'PENDING') {
        pending++;
      }
    }

    return {
      total: members.length,
      active,
      expiringSoon,
      inactive,
      pending,
    };
  }, [members, storeSnapshot.stats]);

  // Filtered & Sorted Members List
  const filteredMembers = useMemo(() => {
    let result = [...members];

    // Status Tab filter
    if (selectedTab === 'ACTIVE') {
      result = result.filter((m) => m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON');
    } else if (selectedTab === 'EXPIRING_SOON') {
      result = result.filter(
        (m) => (m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON') && isExpiringSoon(m.validTill)
      );
    } else if (selectedTab === 'EXPIRED') {
      result = result.filter((m) => m.status === 'EXPIRED');
    } else if (selectedTab === 'INACTIVE') {
      result = result.filter((m) => m.status === 'INACTIVE');
    } else if (selectedTab === 'PENDING') {
      result = result.filter((m) => m.status === 'PENDING');
    }

    // Category filter
    if (selectedCategory !== 'ALL') {
      result = result.filter(
        (m) =>
          m.categoryId === selectedCategory ||
          m.categoryName?.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    // Search query filter (name, phone, email, membershipId, address, city)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          (m.name || '').toLowerCase().includes(q) ||
          (m.phone || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q) ||
          (m.membershipId || '').toLowerCase().includes(q) ||
          (m.categoryName || '').toLowerCase().includes(q) ||
          (m.city || '').toLowerCase().includes(q)
      );
    }

    // Sort order
    if (sortOption === 'name_asc') {
      result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortOption === 'joined_desc') {
      result.sort((a, b) => new Date(b.joinedDate || 0).getTime() - new Date(a.joinedDate || 0).getTime());
    } else if (sortOption === 'expiry_asc') {
      result.sort((a, b) => {
        const timeA = a.validTill ? new Date(a.validTill).getTime() : Infinity;
        const timeB = b.validTill ? new Date(b.validTill).getTime() : Infinity;
        return timeA - timeB;
      });
    }

    return result;
  }, [members, selectedTab, selectedCategory, searchQuery, sortOption]);

  // Paginated slice
  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const paginatedMembers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMembers.slice(start, start + pageSize);
  }, [filteredMembers, currentPage, pageSize]);

  // Modal Triggers
  const handleView = (member: Member) => {
    setProfileModalMember(member);
  };

  const handleViewIdCard = (member: Member) => {
    setIdCardModalMember(member);
  };

  const handleEdit = (member: Member) => {
    setEditModalMember(member);
  };

  const handleResetPassword = (member: Member) => {
    setConfirmationModal({
      visible: true,
      type: 'RESET_PASSWORD',
      member,
    });
  };

  const handleToggleStatus = (member: Member) => {
    setConfirmationModal({
      visible: true,
      type: 'TOGGLE_STATUS',
      member,
    });
  };

  const handleConfirmAction = async (notes?: string) => {
    if (!confirmationModal.member) return;
    const member = confirmationModal.member;

    if (confirmationModal.type === 'TOGGLE_STATUS') {
      const newStatus =
        member.status === 'ACTIVE' || member.status === 'EXPIRING_SOON'
          ? 'INACTIVE'
          : 'ACTIVE';
      await membersStore.updateStatus(member.id, newStatus, notes);
      // update profile modal if currently open
      if (profileModalMember?.id === member.id) {
        setProfileModalMember({
          ...profileModalMember,
          status: newStatus,
        });
      }
      return true;
    } else if (confirmationModal.type === 'RESET_PASSWORD') {
      return await membersStore.resetPassword(member.id);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Membership ID', 'Full Name', 'Mobile Number', 'Email', 'Category', 'Status', 'Joined Date', 'Valid Till', 'Address'];
    const rows = filteredMembers.map((m) => [
      m.membershipId,
      `"${m.name}"`,
      m.phone,
      m.email,
      `"${m.categoryName || ''}"`,
      m.status,
      m.joinedDate,
      m.validTill,
      `"${[m.address, m.city, m.state, m.pincode].filter(Boolean).join(', ')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hrsjm_members_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPrintingCsv = () => {
    const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const headers = [
      'Name',
      'Designation',
      'Jurisdiction',
      'ID Code',
      'Date of Birth',
      'Valid Upto',
      'Address',
      'Photo',
      'Sign.',
    ];
    const rows = filteredMembers.map((m) => {
      const f = getMemberIdCardPrintFields(m);
      return [
        esc(f.name),
        esc(f.designation),
        esc(f.jurisdiction),
        esc(f.idCode),
        esc(f.dateOfBirth),
        esc(f.validUpto),
        esc(f.address),
        esc(f.photoUrl || 'Not Uploaded'),
        esc(f.signatureUrl || 'Authorized Signatory'),
      ];
    });
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hrsjm_id_printing_sheet_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ width: '100%', maxWidth: '1440px', minWidth: 0, margin: '0 auto' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#011F39',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <UserCheck size={18} color="#FAD465" />
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '22px',
                fontWeight: 700,
                color: '#011F39',
                letterSpacing: '-0.02em',
              }}
            >
              Member Management
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 40px', fontSize: '13px', color: '#6B7280' }}>
            Official register of active, verified and honorary organization members across state and national councils
          </p>
        </div>

        {/* Global Page Actions */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setAddModalVisible(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-bold rounded-lg border border-[#E9B82E] bg-[#FAD465] hover:bg-[#E9B82E] text-[#011F39] shadow-xs transition cursor-pointer whitespace-nowrap w-full sm:w-auto"
          >
            <UserPlus size={15} />
            <span>Add Member</span>
          </button>
          <button
            type="button"
            onClick={handleExportPrintingCsv}
            title="Export exact 9-field sequence for ID card printing vendor"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-[13px] font-semibold rounded-lg border border-[#011F39] bg-[#011F39] hover:bg-[#062744] text-[#FAD465] transition cursor-pointer whitespace-nowrap flex-1 sm:flex-none"
          >
            <Download size={14} />
            <span>Export for Printing</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium rounded-lg border border-[#D1D5DB] bg-white hover:bg-slate-50 text-[#374151] transition cursor-pointer whitespace-nowrap flex-1 sm:flex-none"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {successBanner && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span className="truncate">{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="p-1 text-emerald-600 hover:text-emerald-800 rounded-md cursor-pointer shrink-0"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Top 4 KPI Statistics Cards */}
      <MembersStatsCards
        stats={stats}
        selectedTab={selectedTab}
        onSelectTab={(tab) => {
          setSelectedTab(tab);
          setCurrentPage(1);
        }}
      />

      {/* Main Content Card Container */}
      <div
        className="w-full min-w-0 bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-5 box-border overflow-hidden"
      >
        {/* Status Filter Tabs */}
        <MemberStatusTabs
          selectedTab={selectedTab}
          onSelectTab={(tab) => {
            setSelectedTab(tab);
            setCurrentPage(1);
          }}
          stats={stats}
        />

        {/* Search & Actions Bar */}
        <MemberSearchBar
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            setCurrentPage(1);
          }}
          selectedCategory={selectedCategory}
          onCategoryChange={(cat) => {
            setSelectedCategory(cat);
            setCurrentPage(1);
          }}
          categories={categories}
          sortOption={sortOption}
          onSortChange={setSortOption}
          onOpenFilterModal={() => setFilterModalVisible(true)}
          hasActiveFilters={selectedCategory !== 'ALL' || sortOption !== 'default'}
        />

        {/* Mobile Card List (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {paginatedMembers.length > 0 ? (
            paginatedMembers.map((member) => {
              const avatar = getValidAvatarUrl(member.photo);
              return (
                <div
                  key={member.id}
                  onClick={() => handleView(member)}
                  className="py-3.5 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[#011F39] text-[#FAD465] flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200">
                        {avatar ? (
                          <img src={avatar} alt={member.name} className="w-full h-full object-cover" />
                        ) : (
                          getInitials(member.name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#011F39] truncate">
                          {member.name}
                        </div>
                        <div className="font-mono text-[11px] font-semibold text-slate-500">
                          {member.membershipId}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <MemberStatusBadge status={member.status} size="sm" />
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                    <div className="font-semibold text-[#06294D] truncate">
                      {member.categoryName || 'District Active Member'}
                      {member.amount ? ` • ₹${Number(member.amount).toLocaleString('en-IN')}` : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      {member.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone size={11} /> {member.phone}
                        </span>
                      )}
                      {member.email && (
                        <span className="inline-flex items-center gap-1 break-all">
                          <Mail size={11} /> {member.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleView(member)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-[#011F39] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>View Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleViewIdCard(member)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-[#011F39] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <IdCard size={13} />
                      <span>ID Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(member)}
                      className="py-1.5 px-2.5 rounded-lg bg-[#011F39] text-[#FAD465] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit size={13} />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center space-y-2">
              <AlertCircle size={28} className="mx-auto text-slate-400" />
              <div className="text-sm font-semibold text-slate-700">No members found</div>
              <div className="text-xs text-slate-500">
                Try adjusting your search criteria, category filters or lifecycle tabs.
              </div>
            </div>
          )}
        </div>

        {/* Desktop Data Table (>= md) */}
        <div
          className="hidden md:block -mx-3.5 sm:-mx-5 w-[calc(100%+28px)] sm:w-[calc(100%+40px)] overflow-x-auto touch-pan-x"
          style={{
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <table
            style={{
              width: '100%',
              minWidth: '960px',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '13.5px',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#F9FAFB',
                  borderBottom: '1px solid #E5E7EB',
                  borderTop: '1px solid #E5E7EB',
                }}
              >
                <th style={thStyle}>Member Name & ID</th>
                <th style={thStyle}>Contact</th>
                <th style={thStyle}>Category / Post</th>
                <th style={thStyle}>Validity & Dates</th>
                <th style={thStyle}>Days Left</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedMembers.length > 0 ? (
                paginatedMembers.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    onView={handleView}
                    onViewIdCard={handleViewIdCard}
                    onPrintApplication={(m) => setPrintApplication(resolveApplicationForMember(m))}
                    onEdit={handleEdit}
                    onResetPassword={handleResetPassword}
                    onToggleStatus={handleToggleStatus}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={32} color="#9CA3AF" />
                      <div style={{ fontSize: '15px', fontWeight: 600, color: '#374151' }}>
                        No members found
                      </div>
                      <div style={{ fontSize: '13px', color: '#6B7280' }}>
                        Try adjusting your search criteria, category filters or lifecycle tabs.
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTab('ALL');
                          setSelectedCategory('ALL');
                          setSearchQuery('');
                          setSortOption('default');
                        }}
                        style={{
                          marginTop: '8px',
                          padding: '6px 14px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          borderRadius: '6px',
                          border: '1px solid #011F39',
                          backgroundColor: '#FFFFFF',
                          color: '#011F39',
                          cursor: 'pointer',
                        }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filteredMembers.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 mt-3 text-[13px] text-slate-600">
            <div>
              Showing{' '}
              <b>{(currentPage - 1) * pageSize + 1}</b> to{' '}
              <b>{Math.min(currentPage * pageSize, filteredMembers.length)}</b> of{' '}
              <b>{filteredMembers.length}</b> members
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1,
                }}
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <span style={{ padding: '0 8px', fontWeight: 600 }}>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1,
                }}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Comprehensive Modals */}
      <MemberProfileModal
        visible={Boolean(profileModalMember)}
        onClose={() => setProfileModalMember(null)}
        member={profileModalMember}
        onEdit={(m) => {
          setProfileModalMember(null);
          setEditModalMember(m);
        }}
        onResetPassword={handleResetPassword}
        onToggleStatus={handleToggleStatus}
      />

      <MemberIdCardModal
        visible={Boolean(idCardModalMember)}
        onClose={() => setIdCardModalMember(null)}
        member={idCardModalMember}
      />

      <AddMemberModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        categories={categories}
        onCreated={(created) => {
          setSelectedTab('ALL');
          setCurrentPage(1);
          setSuccessBanner(
            created
              ? `Member "${created.name}" (${created.membershipId}) saved successfully.`
              : 'New member registered successfully.'
          );
        }}
      />

      <EditMemberModal
        visible={Boolean(editModalMember)}
        onClose={() => setEditModalMember(null)}
        member={editModalMember}
        categories={categories}
      />

      <MemberConfirmationModal
        visible={confirmationModal.visible}
        onClose={() => setConfirmationModal({ visible: false, type: 'TOGGLE_STATUS', member: null })}
        type={confirmationModal.type}
        member={confirmationModal.member}
        onConfirm={handleConfirmAction}
      />

      <MemberFilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        categories={categories}
        selectedCategory={selectedCategory}
        selectedStatus={selectedTab}
        selectedSort={sortOption}
        onApply={({ category, status, sort }) => {
          setSelectedCategory(category);
          setSelectedTab(status as MemberFilterTab);
          setSortOption(sort);
          setCurrentPage(1);
        }}
        onReset={() => {
          setSelectedCategory('ALL');
          setSelectedTab('ALL');
          setSortOption('default');
          setCurrentPage(1);
        }}
      />

      {/* Official Printable Application Modal */}
      <ApplicationPrintModal
        isOpen={Boolean(printApplication)}
        application={printApplication}
        onClose={() => setPrintApplication(null)}
      />
    </div>
  );
};

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: '12px',
  fontWeight: 600,
  color: '#4B5563',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  whiteSpace: 'nowrap',
};
