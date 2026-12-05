import type React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  FileText,
  ShieldCheck,
  AlertCircle,
  User,
  RotateCw,
} from 'lucide-react';
import { apiClient } from '@/api';
import {
  STANDARD_INCOME_ACCOUNTS,
  STANDARD_RECEIVED_IN_ACCOUNTS,
} from '../data/receiptsFixtures';
import { receiptsStore } from '../store/receiptsStore';
import { formatINR, type PaymentMethod, type IncomeAccountInfo, type ReceivedInAccountInfo } from '../types/receipts.types';

function getInitialDate(): string {
  return new Date().toISOString().slice(0, 10);
}

interface MemberOption {
  id: string;
  membership_number?: string;
  name: string;
  mobile?: string;
  email?: string;
  categoryName?: string;
  fee?: number;
}

export const CreateReceiptPage: React.FC = () => {
  const navigate = useNavigate();

  // Dynamic accounts from API with fixture fallbacks
  const [incomeAccounts, setIncomeAccounts] = useState<IncomeAccountInfo[]>(STANDARD_INCOME_ACCOUNTS);
  const [receivedInAccounts, setReceivedInAccounts] = useState<ReceivedInAccountInfo[]>(STANDARD_RECEIVED_IN_ACCOUNTS);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');

  // Form State
  const [receiptDate, setReceiptDate] = useState(getInitialDate);
  const [receivedFrom, setReceivedFrom] = useState('');
  const [incomeAccountId, setIncomeAccountId] = useState(STANDARD_INCOME_ACCOUNTS[0].id);
  const [receivedInAccountId, setReceivedInAccountId] = useState(STANDARD_RECEIVED_IN_ACCOUNTS[0].id);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [description, setDescription] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load real accounts & members on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const accRes: any = await apiClient.get<any>('/accounts');
        const accList = accRes?.data?.items || accRes?.data || accRes?.items || (Array.isArray(accRes) ? accRes : []);
        if (Array.isArray(accList) && accList.length > 0 && isMounted) {
          const inc = accList.filter((a: any) => a.account_type === 'INCOME' && a.is_active !== false);
          const ast = accList.filter((a: any) => a.account_type === 'ASSET' && a.is_active !== false);
          if (inc.length > 0) {
            setIncomeAccounts(inc);
            // Default to Membership Income (4001) or first income account
            const defaultInc = inc.find((a: any) => a.account_code === '4001') || inc[0];
            setIncomeAccountId(defaultInc.id);
          }
          if (ast.length > 0) {
            setReceivedInAccounts(ast);
            // Default to Bank (1001)
            const defaultBank = ast.find((a: any) => a.account_code === '1001') || ast[0];
            setReceivedInAccountId(defaultBank.id);
          }
        }
      } catch (err) {
        console.warn('Could not fetch chart of accounts:', err);
      }

      try {
        const memRes: any = await apiClient.get<any>('/memberships', { params: { limit: 100 } });
        const memList = memRes?.data?.items || memRes?.data || memRes?.items || (Array.isArray(memRes) ? memRes : []);
        if (Array.isArray(memList) && isMounted) {
          const mapped: MemberOption[] = memList.map((m: any) => {
            const appData = m.application_data || {};
            const name = m.user?.full_name || appData.full_name || 'Member';
            const mobile = m.user?.mobile_number || appData.mobile_number || '';
            const email = m.user?.email || appData.email || '';
            const categoryName = m.category?.name || appData.package_name || 'District Unit';
            const fee = m.category?.fee ? Number(m.category.fee) : 0;
            return {
              id: m.id,
              membership_number: m.membership_number,
              name,
              mobile,
              email,
              categoryName,
              fee,
            };
          });
          setMembers(mapped);
        }
      } catch (err) {
        console.warn('Could not fetch members:', err);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedIncomeAccount =
    incomeAccounts.find((a) => a.id === incomeAccountId) || incomeAccounts[0] || STANDARD_INCOME_ACCOUNTS[0];
  const selectedReceivedInAccount =
    receivedInAccounts.find((a) => a.id === receivedInAccountId) || receivedInAccounts[0] || STANDARD_RECEIVED_IN_ACCOUNTS[0];

  const isMembershipStream = selectedIncomeAccount?.account_code === '4001' || selectedIncomeAccount?.account_name?.toLowerCase().includes('membership');
  const isRenewalStream = selectedIncomeAccount?.account_code === '4002' || selectedIncomeAccount?.account_name?.toLowerCase().includes('renewal');

  // Handle member selection to auto-populate receipt fields
  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    if (!memberId) return;

    const m = members.find((x) => x.id === memberId);
    if (!m) return;

    const memNum = m.membership_number || 'Pending';
    const receivedFromText = `${m.name} (Member: ${memNum})`.trim();
    setReceivedFrom(receivedFromText);

    const contactParts = [m.mobile, m.email].filter(Boolean).join(' / ');

    if (isRenewalStream) {
      if (!amount || amount === '0') setAmount('500');
      setDescription(
        `Membership Renewal | Member: ${m.name}${contactParts ? ` (${contactParts})` : ''} | Status: Renewed Member (ID: ${memNum}) | Category: ${m.categoryName || 'Annual Membership'}`
      );
    } else {
      if (m.fee && m.fee > 0) setAmount(String(m.fee));
      else if (!amount) setAmount('3000');
      setDescription(
        `New Membership Registration | Member: ${m.name}${contactParts ? ` (${contactParts})` : ''} | Status: New Member (ID: ${memNum}) | Category: ${m.categoryName || 'Annual Membership'}`
      );
    }
  };

  const handleStreamQuickSelect = (streamType: 'DONATION' | 'MEMBERSHIP' | 'RENEWAL' | 'OTHER') => {
    let targetCode = '4003';
    if (streamType === 'MEMBERSHIP') targetCode = '4001';
    else if (streamType === 'RENEWAL') targetCode = '4002';
    else if (streamType === 'DONATION') targetCode = '4003';
    else if (streamType === 'OTHER') targetCode = '4004';

    const match = incomeAccounts.find((a) => a.account_code === targetCode);
    if (match) {
      setIncomeAccountId(match.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!receivedFrom.trim()) {
      setError('Please specify the person or entity from whom income was received.');
      return;
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive income amount.');
      return;
    }

    if (!receiptDate) {
      setError('Please choose a valid receipt date.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const created = await receiptsStore.createVoucher({
        receipt_date: receiptDate,
        received_from: receivedFrom.trim(),
        income_account_id: incomeAccountId,
        received_in_account_id: receivedInAccountId,
        amount: numericAmount,
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim() || undefined,
        description: description.trim() || undefined,
      });

      navigate(`/admin/receipts/${created.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record receipt voucher.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1100px] mx-auto pb-10 px-3.5 sm:px-6 box-border overflow-x-hidden">
      {/* Back button */}
      <div style={{ marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => navigate('/admin/receipts')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            fontSize: '13.5px',
            fontWeight: 500,
            borderRadius: '8px',
            border: '1px solid #D1D5DB',
            backgroundColor: '#FFFFFF',
            color: '#374151',
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Receipts</span>
        </button>
      </div>

      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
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
            <FileText size={18} color="#FAD465" />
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
            Record Inward Income Voucher
          </h1>
        </div>
        <p style={{ margin: '4px 0 0 40px', fontSize: '13px', color: '#6B7280' }}>
          Post an official receipt voucher with double-entry journal allocation to bank or cash asset
        </p>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: '#991B1B',
            fontSize: '13.5px',
          }}
        >
          <AlertCircle size={18} color="#DC2626" />
          <span>{error}</span>
        </div>
      )}

      {/* 2-Column Grid: Left Form, Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start w-full">
        {/* Left: Input Form Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            padding: '24px',
          }}
        >
          <h3
            style={{
              margin: '0 0 16px 0',
              fontSize: '15px',
              fontWeight: 700,
              color: '#011F39',
              borderBottom: '1px solid #E5E7EB',
              paddingBottom: '10px',
            }}
          >
            Voucher Details
          </h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Quick Stream Preset Selector */}
            <div>
              <label style={labelStyle}>Quick Select Income Stream</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleStreamQuickSelect('MEMBERSHIP')}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: isMembershipStream ? 700 : 500,
                    backgroundColor: isMembershipStream ? '#EFF6FF' : '#F9FAFB',
                    color: isMembershipStream ? '#1D4ED8' : '#4B5563',
                    border: `1px solid ${isMembershipStream ? '#3B82F6' : '#E5E7EB'}`,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <User size={13} />
                  <span>Membership</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStreamQuickSelect('RENEWAL')}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: isRenewalStream ? 700 : 500,
                    backgroundColor: isRenewalStream ? '#FAF5FF' : '#F9FAFB',
                    color: isRenewalStream ? '#7E22CE' : '#4B5563',
                    border: `1px solid ${isRenewalStream ? '#A855F7' : '#E5E7EB'}`,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <RotateCw size={13} />
                  <span>Renewal</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStreamQuickSelect('DONATION')}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: selectedIncomeAccount?.account_code === '4003' ? 700 : 500,
                    backgroundColor: selectedIncomeAccount?.account_code === '4003' ? '#FEF2F2' : '#F9FAFB',
                    color: selectedIncomeAccount?.account_code === '4003' ? '#DC2626' : '#4B5563',
                    border: `1px solid ${selectedIncomeAccount?.account_code === '4003' ? '#EF4444' : '#E5E7EB'}`,
                    cursor: 'pointer',
                  }}
                >
                  Donation
                </button>
                <button
                  type="button"
                  onClick={() => handleStreamQuickSelect('OTHER')}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: selectedIncomeAccount?.account_code === '4004' ? 700 : 500,
                    backgroundColor: selectedIncomeAccount?.account_code === '4004' ? '#F3F4F6' : '#F9FAFB',
                    color: selectedIncomeAccount?.account_code === '4004' ? '#111827' : '#4B5563',
                    border: `1px solid ${selectedIncomeAccount?.account_code === '4004' ? '#9CA3AF' : '#E5E7EB'}`,
                    cursor: 'pointer',
                  }}
                >
                  Other Income
                </button>
              </div>
            </div>

            {/* Income Account Selection */}
            <div>
              <label style={labelStyle}>
                Income Account (Credit) <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={incomeAccountId}
                onChange={(e) => setIncomeAccountId(e.target.value)}
                style={inputStyle}
              >
                {incomeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.account_code ? `[#${acc.account_code}] ` : ''}
                    {acc.account_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Registered Member Quick Selector (Shown when Membership or Renewal is chosen) */}
            {(isMembershipStream || isRenewalStream) && members.length > 0 && (
              <div style={{ backgroundColor: '#F0F9FF', padding: '12px', borderRadius: '10px', border: '1px solid #BAE6FD' }}>
                <label style={{ ...labelStyle, color: '#0369A1', marginBottom: '6px' }}>
                  Select Registered Member (Auto-fill Member &amp; Category)
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => handleSelectMember(e.target.value)}
                  style={{ ...inputStyle, backgroundColor: '#FFFFFF', borderColor: '#7DD3FC' }}
                >
                  <option value="">-- Choose Member from Database --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.membership_number || 'ID Pending'} - {m.categoryName || 'Member'})
                    </option>
                  ))}
                </select>

                {isRenewalStream && (
                  <div style={{ marginTop: '10px' }}>
                    <span style={{ fontSize: '11.5px', color: '#0284C7', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                      Official Renewal Fee Tiers:
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setAmount('500');
                          if (selectedMemberId) handleSelectMember(selectedMemberId);
                        }}
                        style={{
                          fontSize: '11px',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid #7DD3FC',
                          backgroundColor: amount === '500' ? '#0284C7' : '#FFFFFF',
                          color: amount === '500' ? '#FFFFFF' : '#0369A1',
                          cursor: 'pointer',
                        }}
                      >
                        1st Year: ₹500
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAmount('400');
                          if (selectedMemberId) handleSelectMember(selectedMemberId);
                        }}
                        style={{
                          fontSize: '11px',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid #7DD3FC',
                          backgroundColor: amount === '400' ? '#0284C7' : '#FFFFFF',
                          color: amount === '400' ? '#FFFFFF' : '#0369A1',
                          cursor: 'pointer',
                        }}
                      >
                        2nd Year: ₹400
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAmount('300');
                          if (selectedMemberId) handleSelectMember(selectedMemberId);
                        }}
                        style={{
                          fontSize: '11px',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid #7DD3FC',
                          backgroundColor: amount === '300' ? '#0284C7' : '#FFFFFF',
                          color: amount === '300' ? '#FFFFFF' : '#0369A1',
                          cursor: 'pointer',
                        }}
                      >
                        3rd Year+: ₹300
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Receipt Date */}
            <div>
              <label style={labelStyle}>
                Receipt Date <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="date"
                value={receiptDate}
                onChange={(e) => setReceiptDate(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            {/* Received From */}
            <div>
              <label style={labelStyle}>
                Received From (Donor / Member / Entity) <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="text"
                value={receivedFrom}
                onChange={(e) => setReceivedFrom(e.target.value)}
                placeholder="e.g. Mubasshir Member (Member: HRSJM-00001), Kind Citizen..."
                required
                style={inputStyle}
              />
            </div>

            {/* Received In Account Selection */}
            <div>
              <label style={labelStyle}>
                Received-In Account (Debit Asset) <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={receivedInAccountId}
                onChange={(e) => setReceivedInAccountId(e.target.value)}
                style={inputStyle}
              >
                {receivedInAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.account_code ? `[#${acc.account_code}] ` : ''}
                    {acc.account_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label style={labelStyle}>
                Amount (INR ₹) <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                style={{ ...inputStyle, fontSize: '16px', fontWeight: 600, color: '#059669' }}
              />
            </div>

            {/* Payment Method */}
            <div>
              <label style={labelStyle}>
                Payment Method <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                style={inputStyle}
              >
                <option value="UPI">UPI / Online / Cashfree</option>
                <option value="BANK_TRANSFER">Bank Transfer (IMPS / NEFT / RTGS)</option>
                <option value="CASH">Cash in Hand</option>
                <option value="CHEQUE">Cheque / Demand Draft</option>
                <option value="CARD">Debit / Credit Card</option>
                <option value="OTHER">Other Method</option>
              </select>
            </div>

            {/* Reference Number */}
            <div>
              <label style={labelStyle}>Reference Number / Transaction ID</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. cf_pay_123456, UTR 88990011, CHQ 004412"
                style={inputStyle}
              />
            </div>

            {/* Description / Remittance */}
            <div>
              <label style={labelStyle}>Narration / Remarks</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes or details regarding cause, donor request, or event registration..."
                rows={3}
                style={{ ...inputStyle, fontFamily: 'inherit' }}
              />
            </div>

            {/* Form Actions */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => navigate('/admin/receipts')}
                style={{
                  flex: 1,
                  padding: '11px 16px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  flex: 2,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '11px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#011F39',
                  color: '#FAD465',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.7 : 1,
                  boxShadow: '0 2px 4px rgba(1, 31, 57, 0.15)',
                }}
              >
                <Check size={18} color="#FAD465" />
                <span>{isSubmitting ? 'Recording...' : 'Post Receipt Voucher'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Live Interactive Voucher Preview Card */}
        <div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #E5E7EB',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                backgroundColor: '#011F39',
                padding: '18px 20px',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#FAD465" />
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#FAD465' }}>
                  Live Voucher Slip Preview
                </span>
              </div>
              <span style={{ fontSize: '11px', color: '#93C5FD', textTransform: 'uppercase' }}>
                Auto Generated
              </span>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Receipt Date:</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                  {receiptDate || 'Today'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Received From:</span>
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#011F39' }}>
                  {receivedFrom || '—'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Credit Account:</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1F2937' }}>
                  {selectedIncomeAccount.account_name}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Debit Account:</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1F2937' }}>
                  {selectedReceivedInAccount.account_name}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>Payment Method:</span>
                <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#374151' }}>
                  {paymentMethod}
                </span>
              </div>

              {referenceNumber && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', color: '#6B7280' }}>Reference:</span>
                  <span style={{ fontSize: '12px', fontFamily: 'monospace', color: '#011F39' }}>
                    {referenceNumber}
                  </span>
                </div>
              )}

              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Total Inward Credit:</span>
                <span style={{ fontSize: '24px', fontWeight: 800, color: '#059669' }}>
                  {formatINR(amount || 0)}
                </span>
              </div>
            </div>

            {/* Journal Preview */}
            <div
              style={{
                backgroundColor: '#F9FAFB',
                borderTop: '1px solid #E5E7EB',
                padding: '16px 20px',
                fontSize: '12px',
              }}
            >
              <div style={{ fontWeight: 600, color: '#4B5563', marginBottom: '8px' }}>
                Automatic Double-Entry Journal:
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#111827', marginBottom: '4px' }}>
                <span>Dr. {selectedReceivedInAccount.account_name} (Asset)</span>
                <b>{formatINR(amount || 0)}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                <span style={{ paddingLeft: '12px' }}>Cr. {selectedIncomeAccount.account_name} (Income)</span>
                <b>{formatINR(amount || 0)}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '12.5px',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '6px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  fontSize: '13.5px',
  borderRadius: '8px',
  border: '1px solid #D1D5DB',
  backgroundColor: '#FFFFFF',
  color: '#111827',
  boxSizing: 'border-box',
  outline: 'none',
};
