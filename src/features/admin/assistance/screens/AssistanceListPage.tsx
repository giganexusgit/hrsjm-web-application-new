import type React from 'react';
import { useState, useMemo, useSyncExternalStore, useEffect } from 'react';
import {
  HeartHandshake,
  Download,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  AssistanceRequest,
  AssistanceTabKey,
  AssistanceFilterState,
} from '../types/assistance.types';
import { assistanceStore } from '../store/assistanceStore';
import { AssistanceStatsCards } from '../components/AssistanceStatsCards';
import { AssistanceStatusTabs } from '../components/AssistanceStatusTabs';
import { AssistanceSearchBar } from '../components/AssistanceSearchBar';
import { SeekerRowCard, SeekerMobileCard } from '../components/SeekerRowCard';
import { SeekerDetailsModal } from '../components/SeekerDetailsModal';
import { AddSeekerModal } from '../components/AddSeekerModal';
import { ApproveAssistanceModal } from '../components/ApproveAssistanceModal';
import { RejectAssistanceModal } from '../components/RejectAssistanceModal';
import { AssistanceFiltersModal } from '../components/AssistanceFiltersModal';

export const AssistanceListPage: React.FC = () => {
  // Reactive store snapshot
  const storeSnapshot = useSyncExternalStore(
    assistanceStore.subscribe,
    assistanceStore.getSnapshot
  );
  const requests = storeSnapshot.requests;

  // Filter & Search states
  const [selectedTab, setSelectedTab] = useState<AssistanceTabKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedUrgency, setSelectedUrgency] = useState('ALL');
  const [filterState, setFilterState] = useState<AssistanceFilterState>({});

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals state
  const [detailsModalRequest, setDetailsModalRequest] = useState<AssistanceRequest | null>(null);
  const [detailsInitialTab, setDetailsInitialTab] = useState<'OVERVIEW' | 'REVIEW' | 'DOCUMENTS'>('OVERVIEW');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [filtersModalVisible, setFiltersModalVisible] = useState(false);
  const [approveModalRequest, setApproveModalRequest] = useState<AssistanceRequest | null>(null);
  const [rejectModalRequest, setRejectModalRequest] = useState<AssistanceRequest | null>(null);

  useEffect(() => {
    assistanceStore.fetchRequests();
  }, []);

  // Compute live statistics directly from requests array
  const stats = useMemo(() => {
    let active = 0;
    let urgent = 0;
    let completed = 0;
    let underReview = 0;
    let totalAmount = 0;
    let totalTarget = 0;

    for (const r of requests) {
      const raised = Number(r.raised_amount) || 0;
      const target = Number(r.requested_amount) || 0;
      totalAmount += raised;
      totalTarget += target;

      const isCompleted = r.status === 'CLOSED' || (target > 0 && raised >= target);
      if (r.status === 'PENDING' || r.status === 'UNDER_REVIEW') {
        underReview++;
      } else if (isCompleted) {
        completed++;
      } else if (r.status === 'APPROVED') {
        active++;
      }

      if (r.urgency === 'HIGH' || r.urgency === 'CRITICAL') {
        urgent++;
      }
    }

    return {
      total: requests.length,
      active,
      urgent,
      completed,
      underReview,
      totalAmount,
      totalTarget,
    };
  }, [requests]);

  // Filtered requests list
  const filteredRequests = useMemo(() => {
    let result = [...requests];

    // Status Tab filter
    if (selectedTab === 'ACTIVE') {
      result = result.filter(
        (r) => r.status === 'APPROVED' && (Number(r.raised_amount) || 0) < Number(r.requested_amount || 0)
      );
    } else if (selectedTab === 'UNDER_REVIEW') {
      result = result.filter(
        (r) => r.status === 'UNDER_REVIEW' || r.status === 'PENDING'
      );
    } else if (selectedTab === 'URGENT') {
      result = result.filter((r) => r.urgency === 'HIGH' || r.urgency === 'CRITICAL');
    } else if (selectedTab === 'COMPLETED') {
      result = result.filter(
        (r) => r.status === 'CLOSED' || (Number(r.raised_amount) || 0) >= Number(r.requested_amount || 0)
      );
    } else if (selectedTab === 'APPROVED') {
      result = result.filter((r) => r.status === 'APPROVED');
    } else if (selectedTab === 'REJECTED') {
      result = result.filter((r) => r.status === 'REJECTED');
    }

    // Category filter
    if (selectedCategory !== 'ALL') {
      result = result.filter((r) =>
        r.reason.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    // Urgency filter
    if (selectedUrgency !== 'ALL') {
      result = result.filter((r) => r.urgency === selectedUrgency);
    }

    // Modal filters
    if (filterState.status) {
      result = result.filter((r) => r.status === filterState.status);
    }
    if (filterState.category) {
      result = result.filter((r) =>
        r.reason.toLowerCase().includes((filterState.category || '').toLowerCase())
      );
    }
    if (filterState.urgency) {
      result = result.filter((r) => r.urgency === filterState.urgency);
    }
    if (filterState.minAmount !== undefined) {
      result = result.filter((r) => r.requested_amount >= (filterState.minAmount || 0));
    }
    if (filterState.maxAmount !== undefined) {
      result = result.filter((r) => r.requested_amount <= (filterState.maxAmount || Infinity));
    }

    // Text search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.full_name.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.mobile.includes(q) ||
          (r.email && r.email.toLowerCase().includes(q)) ||
          r.reason.toLowerCase().includes(q) ||
          (r.city && r.city.toLowerCase().includes(q)) ||
          (r.description && r.description.toLowerCase().includes(q))
      );
    }

    return result;
  }, [requests, selectedTab, selectedCategory, selectedUrgency, filterState, searchQuery]);

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRequests = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRequests.slice(start, start + pageSize);
  }, [filteredRequests, safePage, pageSize]);

  const handleView = (request: AssistanceRequest) => {
    setDetailsInitialTab('OVERVIEW');
    setDetailsModalRequest(request);
  };

  const handleReview = (request: AssistanceRequest) => {
    setDetailsInitialTab('REVIEW');
    setDetailsModalRequest(request);
  };

  const handleExportCsv = () => {
    const headers = ['Case ID', 'Beneficiary Name', 'Phone', 'Email', 'Cause', 'Urgency', 'Requested Amount', 'Raised Amount', 'Status', 'City', 'Date'];
    const rows = filteredRequests.map((r) => [
      `#DS${r.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`,
      `"${r.full_name}"`,
      r.mobile,
      r.email || '',
      `"${r.reason}"`,
      r.urgency || 'NORMAL',
      r.requested_amount,
      r.raised_amount || 0,
      r.status,
      `"${r.city || ''}"`,
      r.created_at,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hrsjm_donation_seekers_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasActiveFilters =
    selectedCategory !== 'ALL' ||
    selectedUrgency !== 'ALL' ||
    Boolean(filterState.category) ||
    Boolean(filterState.urgency) ||
    Boolean(filterState.status) ||
    filterState.minAmount !== undefined ||
    filterState.maxAmount !== undefined;

  return (
    <div className="w-full max-w-[1440px] min-w-0 mx-auto overflow-x-hidden">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 min-w-0">
        <div className="min-w-0">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#011F39] flex items-center justify-center shrink-0">
              <HeartHandshake size={18} color="#FAD465" />
            </div>
            <h1 className="m-0 text-xl sm:text-[22px] font-bold text-[#011F39] tracking-tight leading-snug break-words">
              Donation Causes &amp; Aid Management
            </h1>
          </div>
          <p className="mt-1 sm:pl-10.5 text-[13px] text-[#6B7280] leading-relaxed">
            Fundraising, verification and disbursement of medical, education, disaster and social relief grants for approved causes
          </p>
        </div>

        {/* Global Page Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg border border-[#D1D5DB] bg-white hover:bg-slate-50 text-[#374151] cursor-pointer whitespace-nowrap"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Top 5 KPI Statistics Cards */}
      <AssistanceStatsCards
        stats={stats}
        selectedTab={selectedTab}
        onSelectTab={(tab) => {
          setSelectedTab(tab);
          setCurrentPage(1);
        }}
      />

      {/* Main Table Card Container */}
      <div className="w-full min-w-0 bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-5 md:p-6 box-border overflow-hidden">
        {/* Status Filter Tabs */}
        <AssistanceStatusTabs
          selectedTab={selectedTab}
          onSelectTab={(tab) => {
            setSelectedTab(tab);
            setCurrentPage(1);
          }}
          stats={stats}
        />

        {/* Search & Actions Bar */}
        <AssistanceSearchBar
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
          selectedUrgency={selectedUrgency}
          onUrgencyChange={(urg) => {
            setSelectedUrgency(urg);
            setCurrentPage(1);
          }}
          onOpenFilterModal={() => setFiltersModalVisible(true)}
          // onAddSeeker={() => setAddModalVisible(true)}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Mobile & Tablet Cards View (< lg) */}
        <div className="block lg:hidden space-y-3 w-full min-w-0">
          {paginatedRequests.length > 0 ? (
            paginatedRequests.map((request) => (
              <SeekerMobileCard
                key={request.id}
                request={request}
                onView={handleView}
                onReview={handleReview}
              />
            ))
          ) : (
            <div className="flex flex-col items-center gap-2 py-12 px-4 text-center">
              <AlertCircle size={32} color="#9CA3AF" />
              <div className="text-[15px] font-semibold text-[#374151]">
                No assistance requests found
              </div>
              <div className="text-[13px] text-[#6B7280]">
                Try clearing search terms or resetting filters to view all submitted aid cases.
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTab('ALL');
                  setSelectedCategory('ALL');
                  setSelectedUrgency('ALL');
                  setSearchQuery('');
                  setFilterState({});
                }}
                className="mt-2 px-3.5 py-1.5 text-xs font-semibold rounded-md border border-[#011F39] bg-white text-[#011F39] cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>

        {/* Desktop Data Table (>= lg) */}
        <div className="hidden lg:block w-full overflow-x-auto border-t border-slate-200">
          <table
            className="w-full min-w-[920px] border-collapse text-left text-[13.5px]"
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#F9FAFB',
                  borderBottom: '1px solid #E5E7EB',
                  borderTop: '1px solid #E5E7EB',
                }}
              >
                <th style={thStyle}>Beneficiary & Case ID</th>
                <th style={thStyle}>Cause & Urgency</th>
                <th style={thStyle}>Fundraising Target</th>
                <th style={thStyle}>Contact & Date</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRequests.length > 0 ? (
                paginatedRequests.map((request) => (
                  <SeekerRowCard
                    key={request.id}
                    request={request}
                    onView={handleView}
                    onReview={handleReview}
                    onQuickApprove={(r) => setApproveModalRequest(r)}
                    onQuickReject={(r) => setRejectModalRequest(r)}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={32} color="#9CA3AF" />
                      <div style={{ fontSize: '15px', fontWeight: 600, color: '#374151' }}>
                        No assistance requests found
                      </div>
                      <div style={{ fontSize: '13px', color: '#6B7280' }}>
                        Try clearing search terms or resetting filters to view all submitted aid cases.
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTab('ALL');
                          setSelectedCategory('ALL');
                          setSelectedUrgency('ALL');
                          setSearchQuery('');
                          setFilterState({});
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
                        Clear All Filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filteredRequests.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E5E7EB] mt-3 text-[13px] text-[#4B5563]">
            <div>
              Showing{' '}
              <b>{(safePage - 1) * pageSize + 1}</b> to{' '}
              <b>{Math.min(safePage * pageSize, filteredRequests.length)}</b> of{' '}
              <b>{filteredRequests.length}</b> assistance requests
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  cursor: safePage === 1 ? 'not-allowed' : 'pointer',
                  opacity: safePage === 1 ? 0.5 : 1,
                }}
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <span style={{ padding: '0 8px', fontWeight: 600 }}>
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  cursor: safePage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: safePage === totalPages ? 0.5 : 1,
                }}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <SeekerDetailsModal
        visible={Boolean(detailsModalRequest)}
        onClose={() => setDetailsModalRequest(null)}
        request={detailsModalRequest}
        initialTab={detailsInitialTab}
        onStatusUpdated={() => {
          assistanceStore.fetchRequests();
          if (detailsModalRequest) {
            const updated = assistanceStore.getById(detailsModalRequest.id);
            if (updated) setDetailsModalRequest(updated);
          }
        }}
      />

      <AddSeekerModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onCreated={() => {
          assistanceStore.fetchRequests();
        }}
      />

      <ApproveAssistanceModal
        visible={Boolean(approveModalRequest)}
        onClose={() => setApproveModalRequest(null)}
        request={approveModalRequest}
        onSuccess={() => {
          assistanceStore.fetchRequests();
        }}
      />

      <RejectAssistanceModal
        visible={Boolean(rejectModalRequest)}
        onClose={() => setRejectModalRequest(null)}
        request={rejectModalRequest}
        onSuccess={() => {
          assistanceStore.fetchRequests();
        }}
      />

      <AssistanceFiltersModal
        visible={filtersModalVisible}
        onClose={() => setFiltersModalVisible(false)}
        filterState={filterState}
        onApply={(f) => {
          setFilterState(f);
          setCurrentPage(1);
        }}
        onReset={() => {
          setFilterState({});
          setSelectedCategory('ALL');
          setSelectedUrgency('ALL');
          setCurrentPage(1);
        }}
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
};

