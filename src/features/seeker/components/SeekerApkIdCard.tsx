import React from 'react';
import { OfficialIdCard } from '@/components/common/OfficialIdCard';

export interface SeekerApkIdCardProps {
  fullName?: string;
  roleSubtitle?: string;
  seekerId?: string;
  validTill?: string;
  joinedOn?: string;
  status?: string;
  avatarUrl?: string;
  jurisdiction?: string;
  dateOfBirth?: string;
  address?: string;
  interactive?: boolean;
  allowFlip?: boolean;
  isFlipped?: boolean;
  onFlip?: () => void;
  onQrClick?: () => void;
  className?: string;
}

export const SeekerApkIdCard: React.FC<SeekerApkIdCardProps> = ({
  fullName = 'HRSJM Seeker',
  roleSubtitle = 'User',
  seekerId = '',
  validTill = 'Lifetime / Active',
  status = 'Active',
  avatarUrl,
  jurisdiction = 'Public Portal',
  dateOfBirth = '—',
  address = '—',
  interactive = false,
  allowFlip = false,
  isFlipped,
  onFlip,
  onQrClick,
  className = '',
}) => {
  return (
    <OfficialIdCard
      name={fullName}
      designation={roleSubtitle}
      jurisdiction={jurisdiction}
      idCode={seekerId || 'HRSJM-SEK-F1B7'}
      dateOfBirth={dateOfBirth}
      validUpto={validTill}
      address={address}
      photoUrl={avatarUrl}
      status={status}
      interactive={interactive}
      allowFlip={allowFlip}
      isFlipped={isFlipped}
      onFlip={onFlip}
      onQrClick={onQrClick}
      className={className}
    />
  );
};
