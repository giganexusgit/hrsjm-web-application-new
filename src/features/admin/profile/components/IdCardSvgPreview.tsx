import React, { useState } from 'react';
import { RefreshCw, Printer } from 'lucide-react';
import type { AdminProfile } from '../types/profile.types';
import { profileService } from '../services/profileService';
import { OfficialIdCard } from '@/components/common/OfficialIdCard';

interface IdCardSvgPreviewProps {
  profile: AdminProfile;
  interactive?: boolean;
}

export const IdCardSvgPreview: React.FC<IdCardSvgPreviewProps> = ({
  profile,
  interactive = true,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const effectiveId = profile.memberId || profile.adminId || '';
  const jurisdiction =
    [profile.city, profile.state].filter(Boolean).join(', ') ||
    profile.department ||
    'National Secretariat';

  const handlePrint = (e: React.MouseEvent) => {
    e.stopPropagation();
    profileService.printIdCard(profile);
  };

  return (
    <div className="flex flex-col items-center w-full min-w-0">
      {interactive && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 w-full max-w-[460px] mb-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#06294D] bg-[#EEF2F6] px-2.5 py-1 rounded-full self-start sm:self-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            <span>{isFlipped ? 'Back Side: Terms & Seal' : 'Front Side: Identification'}</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white border border-slate-300 text-[#06294D] hover:bg-slate-50 transition-colors cursor-pointer"
              title="Flip Card"
            >
              <RefreshCw size={14} className="text-[#06294D]" />
              <span>{isFlipped ? 'Show Front' : 'Show Back'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#06294D] border border-[#06294D] text-white hover:bg-[#083563] transition-colors cursor-pointer"
              title="Print or Save PDF"
            >
              <Printer size={14} className="text-[#FAD465]" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      )}

      <OfficialIdCard
        name={profile.fullName || profile.accountName || 'HRSJM Official'}
        designation={profile.designation || profile.role || profile.membershipType || 'Admin'}
        jurisdiction={jurisdiction}
        idCode={effectiveId}
        dateOfBirth={profile.dateOfBirth || '—'}
        validUpto={profile.validTill || 'Lifetime / Active'}
        address={[profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ') || jurisdiction}
        photoUrl={profile.avatar}
        status={profile.accountStatus || 'Active'}
        interactive={interactive}
        allowFlip={interactive}
        isFlipped={isFlipped}
        onFlip={() => interactive && setIsFlipped((prev) => !prev)}
      />
    </div>
  );
};
