import type { Member } from '../types/members.types';
import {
  formatOfficialIdCardClipboardText,
  printOfficialIdCardSheet,
  type OfficialIdCardPrintData,
} from '@/utils/officialIdCardPrint';

export interface IdCardPrintFields {
  name: string;
  designation: string;
  jurisdiction: string;
  idCode: string;
  dateOfBirth: string;
  validUpto: string;
  address: string;
  photoUrl: string;
  signatureUrl: string;
}

export function formatPrintDate(raw?: string | null, fallback = '—'): string {
  if (!raw) return fallback;
  if (raw.includes('Lifetime')) return 'Lifetime / Active';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function resolveMemberValidUpto(member: Member): string {
  if (member.validTill && member.validTill.includes('Lifetime')) {
    return 'Lifetime / Active';
  }
  if (member.validTill) {
    const d = new Date(member.validTill);
    if (!Number.isNaN(d.getTime())) return formatPrintDate(member.validTill);
  }
  if (member.joinedDate) {
    const jd = new Date(member.joinedDate);
    if (!Number.isNaN(jd.getTime())) {
      return formatPrintDate(new Date(jd.getTime() + 365 * 86400000).toISOString());
    }
  }
  return formatPrintDate(new Date(Date.now() + 365 * 86400000).toISOString());
}

export function getMemberIdCardPrintFields(member: Member): IdCardPrintFields {
  const jurisdiction =
    member.jurisdiction ||
    [member.city, member.state].filter(Boolean).join(', ') ||
    'National / District';

  const fullAddress =
    [member.address, member.city, member.state, member.pincode]
      .filter(Boolean)
      .join(', ') || '—';

  return {
    name: member.name || '—',
    designation: member.designation || member.categoryName || 'Member',
    jurisdiction,
    idCode: member.membershipId || '—',
    dateOfBirth: formatPrintDate(member.dob, member.dob || '—'),
    validUpto: resolveMemberValidUpto(member),
    address: fullAddress,
    photoUrl: member.photo || '',
    signatureUrl: member.signatureUrl || '',
  };
}

export function formatMemberPrintClipboardText(member: Member): string {
  const f = getMemberIdCardPrintFields(member);
  return formatOfficialIdCardClipboardText(f);
}

export function printMemberIdCardWithSheet(member: Member): void {
  const f = getMemberIdCardPrintFields(member);
  const payload: OfficialIdCardPrintData = {
    ...f,
    status: member.status === 'ACTIVE' ? 'Active' : member.status,
  };
  printOfficialIdCardSheet(payload);
}
