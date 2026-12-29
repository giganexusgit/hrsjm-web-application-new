import type React from 'react';
import { useState } from 'react';
import { X, Printer, RefreshCw, ShieldCheck, ExternalLink, Copy, Check } from 'lucide-react';
import type { Member } from '../types/members.types';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { OfficialIdCard } from '@/components/common/OfficialIdCard';
import { getPublicVerificationUrl } from '@/utils/verificationUrl';
import {
  formatMemberPrintClipboardText,
  getMemberIdCardPrintFields,
  printMemberIdCardWithSheet,
} from '../utils/idCardPrintHelper';

interface MemberIdCardModalProps {
  visible: boolean;
  onClose: () => void;
  member: Member | null;
}

export const MemberIdCardModal: React.FC<MemberIdCardModalProps> = ({
  visible,
  onClose,
  member,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  useLockBodyScroll(Boolean(visible && member));

  if (!visible || !member) return null;

  const printFields = getMemberIdCardPrintFields(member);

  const handlePrint = () => {
    printMemberIdCardWithSheet(member);
  };

  const handleCopyForPrinting = async () => {
    const text = formatMemberPrintClipboardText(member);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 31, 57, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '520px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #E5E7EB',
            backgroundColor: '#011F39',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} color="#FAD465" />
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
              Official Membership Smart ID Card
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '6px',
              width: '30px',
              height: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body: Canonical ID Card Preview */}
        <div
          style={{
            padding: '20px',
            backgroundColor: '#F3F4F6',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{ width: '100%', maxWidth: '460px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>
              {isFlipped ? 'Back Side (Registry & Barcode)' : 'Front Side (Identification)'}
            </span>
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                fontSize: '12px',
                fontWeight: 600,
                color: '#011F39',
                backgroundColor: '#FFFFFF',
                border: '1px solid #D1D5DB',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={12} />
              <span>{isFlipped ? 'Show Front' : 'Flip to Back'}</span>
            </button>
          </div>

          <OfficialIdCard
            name={printFields.name}
            designation={printFields.designation}
            jurisdiction={printFields.jurisdiction}
            idCode={printFields.idCode}
            dateOfBirth={printFields.dateOfBirth}
            validUpto={printFields.validUpto}
            address={printFields.address}
            photoUrl={printFields.photoUrl}
            signatureUrl={printFields.signatureUrl}
            status={member.status === 'ACTIVE' ? 'Active' : member.status}
            interactive={true}
            allowFlip={true}
            isFlipped={isFlipped}
            onFlip={() => setIsFlipped((prev) => !prev)}
          />
        </div>

        {/* Modal Actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '14px 20px',
            borderTop: '1px solid #E5E7EB',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ fontSize: '12px', color: '#6B7280' }}>
            Official printable resolution (300 DPI vector)
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleCopyForPrinting}
              title="Copy exact 9-field sequence for printing vendor"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: copied ? '#047857' : '#06294D',
                border: `1px solid ${copied ? '#10B981' : '#CBD5E1'}`,
                borderRadius: '8px',
                backgroundColor: copied ? '#ECFDF5' : '#F8FAFC',
                cursor: 'pointer',
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied!' : 'Copy for Printer'}</span>
            </button>
            <a
              href={getPublicVerificationUrl(member.membershipId)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#855B14',
                border: '1px solid #CAA048',
                borderRadius: '8px',
                backgroundColor: '#FAF5EA',
                textDecoration: 'none',
                cursor: 'pointer',
              }}
            >
              <ExternalLink size={14} />
              <span>Verify Online</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#011F39',
                border: '1px solid #011F39',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <Printer size={15} />
              <span>Print ID Card</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 14px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: '#011F39',
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
