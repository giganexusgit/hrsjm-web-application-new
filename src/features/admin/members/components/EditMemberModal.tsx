import type React from 'react';
import { useState } from 'react';
import { X, Save, Edit3, Calendar } from 'lucide-react';
import type { Member, MembershipCategoryItem } from '../types/members.types';
import { membersStore } from '../store/membersStore';
import { membersService } from '../services/membersService';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { CalendarDatePicker } from '@/components/common/CalendarDatePicker';
import { calculateAge } from '@/utils/age';

function getLocalTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeToIsoDate(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed.includes('Lifetime')) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const dmy = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  return '';
}

function addYearsToIsoDate(baseIso: string, years: number): string {
  if (!baseIso || !Number.isFinite(years) || years < 1) return '';
  const [y, m, day] = baseIso.split('-').map(Number);
  if (!y || !m || !day) return '';
  const targetYear = y + Math.trunc(years);
  const clampedDay = Math.min(day, new Date(targetYear, m, 0).getDate());
  return `${targetYear}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

interface EditMemberModalProps {
  visible: boolean;
  onClose: () => void;
  member: Member | null;
  categories: MembershipCategoryItem[];
  onSaved?: () => void;
}

interface EditMemberFormProps {
  member: Member;
  categories: MembershipCategoryItem[];
  onClose: () => void;
  onSaved?: () => void;
}

const EditMemberForm: React.FC<EditMemberFormProps> = ({
  member,
  categories,
  onClose,
  onSaved,
}) => {
  const [todayIso] = useState(() => getLocalTodayIso());
  const [fullName, setFullName] = useState(member.name || '');
  const [membershipNumber, setMembershipNumber] = useState(
    member.membershipId && member.membershipId !== '—' ? member.membershipId : ''
  );
  const [memberIdDupMsg, setMemberIdDupMsg] = useState('');
  const [phone, setPhone] = useState(member.phone && member.phone !== '—' ? member.phone : '');
  const [email, setEmail] = useState(member.email && member.email !== '—' ? member.email : '');
  const [categoryId, setCategoryId] = useState(member.categoryId || '1');
  const [startDate, setStartDate] = useState(() => normalizeToIsoDate(member.joinedDate));
  const [expiryDate, setExpiryDate] = useState(() => normalizeToIsoDate(member.validTill));
  const [tenureYears, setTenureYears] = useState('');
  const [memberStatus, setMemberStatus] = useState<'ACTIVE' | 'INACTIVE' | 'EXPIRED'>(
    member.status === 'EXPIRED'
      ? 'EXPIRED'
      : member.status === 'INACTIVE'
        ? 'INACTIVE'
        : 'ACTIVE'
  );
  const [paymentStatus, setPaymentStatus] = useState<'PAID' | 'UNPAID'>(
    member.paymentStatus === 'UNPAID' ? 'UNPAID' : 'PAID'
  );
  const [gender, setGender] = useState(member.gender || 'Male');
  const [dob, setDob] = useState(() => normalizeToIsoDate(member.dob));
  const [qualification, setQualification] = useState(member.qualification || '');
  const [fatherName, setFatherName] = useState(member.fatherName || '');
  const [address, setAddress] = useState(member.address || '');
  const [city, setCity] = useState(member.city || '');
  const [state, setState] = useState(member.state || '');
  const [pincode, setPincode] = useState(member.pincode || '');
  const [adminNotes, setAdminNotes] = useState(member.adminNotes || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Full Name is required.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) {
      setErrorMsg('Mobile number must be exactly 10 digits.');
      return;
    }

    if (dob && (calculateAge(dob) ?? 0) < 18) {
      setErrorMsg('Member must be at least 18 years old.');
      return;
    }

    if (startDate && expiryDate && expiryDate < startDate) {
      setErrorMsg('Valid Till date cannot be earlier than Member Since date.');
      return;
    }

    const cleanMemberId = membershipNumber.trim().toUpperCase();
    if (cleanMemberId && !/^[A-Z0-9][A-Z0-9_-]{2,49}$/.test(cleanMemberId)) {
      setErrorMsg('Member ID must be 3-50 characters (letters, numbers, hyphens, underscores).');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      if (cleanMemberId && cleanMemberId !== (member.membershipId || '').trim().toUpperCase()) {
        const dup = await membersService.checkDuplicate({
          membership_number: cleanMemberId,
          exclude_id: member.id,
        });
        if (dup?.isDuplicate) {
          const msg = dup.message || `Membership ID "${cleanMemberId}" is already assigned to another member.`;
          setMemberIdDupMsg(msg);
          setErrorMsg(msg);
          return;
        }
      }

      await membersStore.updateMember(member.id, {
        category_id: categoryId,
        ...(cleanMemberId ? { membership_number: cleanMemberId } : {}),
        ...(startDate ? { start_date: new Date(`${startDate}T00:00:00.000Z`).toISOString() } : {}),
        ...(expiryDate ? { expiry_date: new Date(`${expiryDate}T23:59:59.000Z`).toISOString() } : {}),
        status:
          expiryDate && new Date(expiryDate).getTime() < Date.now() && memberStatus === 'ACTIVE'
            ? 'EXPIRED'
            : memberStatus,
        payment_status: paymentStatus,
        application_data: {
          full_name: fullName.trim(),
          mobile_number: phone.trim(),
          email: email.trim(),
          personal_details: {
            dob,
            gender,
            qualification,
            father_name: fatherName,
            address,
            city,
            state,
            pincode,
          },
        },
        admin_notes: adminNotes,
      });

      onSaved?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update member records.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
        {errorMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              fontSize: '13px',
              fontWeight: 500,
              marginBottom: '16px',
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Basic Info */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
          <div>
            <label style={labelStyle}>Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Mobile Number *</label>
            <input
              type="tel"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Official Member ID (Admin Only)</label>
            <input
              type="text"
              maxLength={50}
              value={membershipNumber}
              onChange={(e) => {
                setMembershipNumber(e.target.value.toUpperCase());
                if (memberIdDupMsg) setMemberIdDupMsg('');
              }}
              placeholder="e.g. HRSJM-00001"
              style={{
                ...inputStyle,
                borderColor: memberIdDupMsg ? '#DC2626' : '#CBD5E1',
                fontFamily: 'monospace',
                fontWeight: 600,
              }}
            />
            {memberIdDupMsg && (
              <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: '#DC2626' }}>{memberIdDupMsg}</p>
            )}
          </div>

          <div>
            <label style={labelStyle}>Membership Category / Post</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              style={inputStyle}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Membership Status</label>
            <select
              value={memberStatus}
              onChange={(e) => setMemberStatus(e.target.value as 'ACTIVE' | 'INACTIVE' | 'EXPIRED')}
              style={inputStyle}
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive (Manually Deactivated)</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Payment Status</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as 'PAID' | 'UNPAID')}
              style={inputStyle}
            >
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Membership Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        {/* Personal Details */}
        <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#011F39' }}>
            Personal Details
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                style={inputStyle}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Qualification</label>
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g. Graduate, LL.B"
                style={inputStyle}
              />
            </div>

            <div>
              <CalendarDatePicker
                label="Date of Birth"
                minAge={18}
                maxDate={todayIso}
                value={dob}
                onChange={(val) => {
                  setDob(val);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="dd-mm-yyyy"
              />
            </div>

            <div>
              <label style={labelStyle}>Father / Guardian Name</label>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="Father's / Husband's full name"
                style={{ ...inputStyle, padding: '10px 12px', borderRadius: '12px' }}
              />
            </div>

            <div
              style={{
                gridColumn: 'span 2',
                padding: '14px',
                borderRadius: '12px',
                backgroundColor: '#FAF7F0',
                border: '1px solid #E5DEC9',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, color: '#011F39' }}>
                  <Calendar size={14} color="#062744" />
                  <span>Membership Tenure</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                  {[
                    { label: '+1Y', years: 1 },
                    { label: '+2Y', years: 2 },
                    { label: '+5Y', years: 5 },
                    { label: '+10Y', years: 10 },
                    { label: 'Lifetime', years: 100 },
                  ].map((preset) => {
                    const isSelected = Number(tenureYears) === preset.years;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const baseIso = startDate || todayIso;
                          if (!startDate) setStartDate(baseIso);
                          setTenureYears(String(preset.years));
                          setExpiryDate(addYearsToIsoDate(baseIso, preset.years));
                          if (errorMsg) setErrorMsg('');
                        }}
                        style={{
                          padding: '5px 9px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          borderRadius: '8px',
                          border: isSelected ? '1px solid #062744' : '1px solid #D1D5DB',
                          backgroundColor: isSelected ? '#062744' : '#FFFFFF',
                          color: isSelected ? '#FAD465' : '#011F39',
                          cursor: 'pointer',
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      padding: '3px 8px',
                    }}
                  >
                    <input
                      type="number"
                      min={1}
                      max={100}
                      placeholder="Yrs"
                      aria-label="Validity years"
                      value={tenureYears}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setTenureYears(raw);
                        const yrs = parseInt(raw, 10);
                        if (!Number.isNaN(yrs) && yrs >= 1 && yrs <= 100) {
                          const baseIso = startDate || todayIso;
                          if (!startDate) setStartDate(baseIso);
                          setExpiryDate(addYearsToIsoDate(baseIso, yrs));
                        }
                      }}
                      style={{
                        width: '38px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: '#011F39',
                        border: 'none',
                        outline: 'none',
                        textAlign: 'center',
                      }}
                    />
                    <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#6B7280' }}>Yrs</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <CalendarDatePicker
                    label="Member Since (From)"
                    minDate="1950-01-01"
                    maxDate="2100-12-31"
                    value={startDate}
                    onChange={(val) => {
                      setStartDate(val);
                      const yrs = parseInt(tenureYears, 10);
                      if (val && !Number.isNaN(yrs) && yrs >= 1 && yrs <= 100) {
                        setExpiryDate(addYearsToIsoDate(val, yrs));
                      }
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="dd-mm-yyyy"
                  />
                </div>

                <div>
                  <CalendarDatePicker
                    label="Valid Till (Expiry Date)"
                    minDate={startDate || '1950-01-01'}
                    maxDate="2135-12-31"
                    value={expiryDate}
                    onChange={(val) => {
                      setExpiryDate(val);
                      setTenureYears('');
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="dd-mm-yyyy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Address */}
        <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px', marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', fontWeight: 700, color: '#011F39' }}>
            Residential Address
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px' }}>
            <div style={{ gridColumn: 'span 3' }}>
              <label style={labelStyle}>Street Address / House No.</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* Admin Notes */}
        <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px' }}>
          <label style={labelStyle}>Admin Remarks / Notes</label>
          <textarea
            rows={2}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Internal verification notes..."
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '14px 24px',
          borderTop: '1px solid #E5E7EB',
          backgroundColor: '#F9FAFB',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '9px 18px',
            fontSize: '13px',
            fontWeight: 600,
            color: '#4B5563',
            backgroundColor: '#FFFFFF',
            border: '1px solid #D1D5DB',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 22px',
            fontSize: '13.5px',
            fontWeight: 600,
            color: '#FFFFFF',
            backgroundColor: '#011F39',
            border: 'none',
            borderRadius: '8px',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
          }}
        >
          <Save size={15} />
          <span>{isSubmitting ? 'Saving Changes...' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  );
};

export const EditMemberModal: React.FC<EditMemberModalProps> = ({
  visible,
  onClose,
  member,
  categories,
  onSaved,
}) => {
  useLockBodyScroll(Boolean(visible && member));

  if (!visible || !member) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 31, 57, 0.55)',
        backdropFilter: 'blur(3px)',
        zIndex: 1050,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overscrollBehavior: 'contain',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            backgroundColor: '#011F39',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Edit3 size={18} color="#FAD465" />
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#FFFFFF' }}>
              Edit Member Profile: {member.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#FFFFFF',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Sub-form with key={member.id} */}
        <EditMemberForm
          key={member.id}
          member={member}
          categories={categories}
          onClose={onClose}
          onSaved={onSaved}
        />
      </div>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '12.5px',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '5px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  fontSize: '13px',
  borderRadius: '8px',
  border: '1px solid #D1D5DB',
  backgroundColor: '#FFFFFF',
  color: '#1F2937',
  outline: 'none',
  boxSizing: 'border-box',
};
