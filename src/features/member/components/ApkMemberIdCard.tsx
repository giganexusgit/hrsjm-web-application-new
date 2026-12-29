import React from 'react';
import { OfficialIdCard } from '@/components/common/OfficialIdCard';
import type { MemberProfile } from '../types/member.types';

export interface ApkMemberIdCardProps {
  member?: MemberProfile;
  fullName?: string;
  membershipType?: string;
  memberId?: string;
  validTill?: string;
  joinedOn?: string;
  status?: string;
  avatarUrl?: string;
  jurisdiction?: string;
  dateOfBirth?: string;
  address?: string;
  signatureUrl?: string;
  interactive?: boolean;
  allowFlip?: boolean;
  isFlipped?: boolean;
  onFlip?: () => void;
  onQrClick?: () => void;
  className?: string;
}

export const ApkMemberIdCard: React.FC<ApkMemberIdCardProps> = ({
  member,
  fullName,
  membershipType,
  memberId,
  validTill,
  status,
  avatarUrl,
  jurisdiction,
  dateOfBirth,
  address,
  signatureUrl,
  interactive = false,
  allowFlip = false,
  isFlipped,
  onFlip,
  onQrClick,
  className = '',
}) => {
  const resolvedName = fullName || member?.fullName || 'HRSJM Member';
  const resolvedDesignation = membershipType || member?.categoryTitle || 'Member';
  const resolvedId = memberId || member?.membershipNumber || 'HRSJM-47611';
  const resolvedValidUpto = validTill || member?.validUpto || 'Lifetime / Active';
  const resolvedStatus = status || member?.status || 'Active';
  const resolvedAvatar = avatarUrl || member?.avatarUrl;
  const resolvedJurisdiction =
    jurisdiction ||
    member?.chapter ||
    [member?.address?.city, member?.address?.state].filter(Boolean).join(', ') ||
    'National / District';
  const resolvedDob = dateOfBirth || member?.dob || '—';
  const resolvedAddress =
    address ||
    (member?.address
      ? [member.address.line, member.address.city, member.address.state, member.address.pincode]
          .filter(Boolean)
          .join(', ')
      : '—');

  return (
    <OfficialIdCard
      name={resolvedName}
      designation={resolvedDesignation}
      jurisdiction={resolvedJurisdiction}
      idCode={resolvedId}
      dateOfBirth={resolvedDob}
      validUpto={resolvedValidUpto}
      address={resolvedAddress}
      photoUrl={resolvedAvatar}
      signatureUrl={signatureUrl}
      status={resolvedStatus}
      interactive={interactive}
      allowFlip={allowFlip}
      isFlipped={isFlipped}
      onFlip={onFlip}
      onQrClick={onQrClick}
      className={className}
    />
  );
};
