import React, { useState } from 'react';
import { Phone } from 'lucide-react';
import { generateQrMatrix } from '@/features/admin/profile/utils/qrGenerator';
import { BarcodeSvg } from '@/components/common/BarcodeSvg';
import { getPublicVerificationUrl } from '@/utils/verificationUrl';
import idCardBg from '@/assets/id_card_bg.png';
import hrsjmLogo from '@/assets/hrsjm_logo.png';

export interface OfficialIdCardProps {
  name: string;
  designation: string;
  jurisdiction?: string;
  idCode: string;
  dateOfBirth?: string;
  validUpto?: string;
  address?: string;
  photoUrl?: string | null;
  signatureUrl?: string | null;
  status?: string;
  interactive?: boolean;
  allowFlip?: boolean;
  isFlipped?: boolean;
  onFlip?: () => void;
  onQrClick?: () => void;
  maxWidth?: number;
  className?: string;
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'HR';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const OfficialIdCard: React.FC<OfficialIdCardProps> = ({
  name,
  designation,
  jurisdiction = 'National / District',
  idCode,
  dateOfBirth = '—',
  validUpto = 'Lifetime / Active',
  address = '—',
  photoUrl,
  signatureUrl,
  status = 'Active',
  interactive = true,
  allowFlip = true,
  isFlipped: controlledFlipped,
  onFlip,
  onQrClick,
  maxWidth = 460,
  className = '',
}) => {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [signError, setSignError] = useState(false);

  const isFlipped = controlledFlipped !== undefined ? controlledFlipped : internalFlipped;
  const effectiveId = (idCode || 'HRSJM-00001').trim();
  const verificationUrl = getPublicVerificationUrl(effectiveId);
  const qrMatrix = React.useMemo(() => generateQrMatrix(verificationUrl, 25), [verificationUrl]);

  const statusLabel = status
    ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
    : 'Active';
  const isActive = statusLabel.toLowerCase() === 'active';

  const handleCardClick = () => {
    if (onFlip) {
      onFlip();
    } else if (allowFlip && interactive) {
      setInternalFlipped((prev) => !prev);
    }
  };

  const handleQrClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onQrClick) {
      onQrClick();
    } else if (typeof window !== 'undefined') {
      window.open(verificationUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const qrSize = qrMatrix.length || 21;

  return (
    <div
      onClick={handleCardClick}
      title={interactive || allowFlip ? 'Click to flip card' : undefined}
      className={`relative select-none transition-all duration-300 ${
        interactive || allowFlip || onFlip ? 'cursor-pointer hover:shadow-2xl hover:scale-[1.01]' : ''
      } ${className}`}
      style={{
        width: '100%',
        maxWidth: `${maxWidth}px`,
        aspectRatio: '85.6 / 54',
        perspective: '1200px',
      }}
    >
      <div
        className="w-full h-full relative transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* ════════════════ FRONT FACE (Canonical HRSJM Smart ID Card) ════════════════ */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border border-[#CAA048]/45 flex flex-col justify-between"
          style={{
            backgroundColor: '#031735',
            backgroundImage: `url(${idCardBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* 1. Header Cream Shape with Gold Curved Border */}
          <div
            className="absolute top-0 left-0 bg-[#FAF5EA] border-b-[1.5px] border-r-[1.5px] border-[#CAA048] flex items-center px-3 sm:px-3.5 z-10 shadow-xs"
            style={{
              width: '72%',
              height: '30%',
              borderBottomRightRadius: '22px',
            }}
          >
            <div className="flex items-center gap-2 sm:gap-2.5 w-full">
              <div className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center">
                <img
                  src={hrsjmLogo}
                  alt="HRSJM Seal"
                  className="w-full h-full object-contain drop-shadow-xs"
                />
              </div>

              <div className="flex flex-col justify-center min-w-0">
                <span className="font-serif font-extrabold text-[12px] sm:text-[14px] text-[#051B3A] leading-none tracking-wide">
                  HRSJM
                </span>
                <span className="font-sans font-extrabold text-[6.5px] sm:text-[8px] text-[#051B3A] tracking-[0.04em] leading-tight mt-0.5 uppercase truncate">
                  HUMAN RIGHTS AND SOCIAL JUSTICE MISSION
                </span>
                <span className="font-sans font-bold text-[7px] sm:text-[8.5px] text-[#051B3A] leading-tight mt-0.5 truncate">
                  मानव अधिकार एवं सामाजिक न्याय मिशन
                </span>
              </div>
            </div>
          </div>

          {/* 2. Status Badge */}
          <div className="absolute top-2.5 right-3 z-10">
            <span
              className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-white text-[9px] sm:text-[10px] font-bold tracking-wide shadow-xs ${
                isActive ? 'bg-[#1E6539]' : 'bg-amber-600'
              }`}
            >
              {statusLabel}
            </span>
          </div>

          {/* 3. Golden Swoosh Accent Line */}
          <svg
            className="absolute right-0 bottom-0 pointer-events-none z-10"
            width="115"
            height="70"
            viewBox="0 0 120 75"
            fill="none"
          >
            <path
              d="M 5 75 Q 65 62 120 18"
              stroke="#CAA048"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          </svg>

          {/* 4. Main Body: Photo + Sign (Left), 7-Field Sequence (Middle), QR Code (Right) */}
          <div className="absolute bottom-0 left-0 right-0 h-[70%] px-3 sm:px-3.5 pb-2.5 sm:pb-3 flex items-center justify-between gap-2 sm:gap-2.5 z-10">
            {/* Left Column: Photo + Sign. */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="w-[54px] h-[64px] sm:w-[62px] sm:h-[74px] rounded-lg overflow-hidden border-[1.5px] border-[#CAA048] bg-[#0A2550] shadow-md flex items-center justify-center">
                {photoUrl && !imgError ? (
                  <img
                    src={photoUrl}
                    alt={name}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-serif font-extrabold text-base sm:text-lg text-[#F6B819] tracking-wide">
                    {getInitials(name)}
                  </span>
                )}
              </div>

              <div className="w-[54px] sm:w-[62px] h-[17px] sm:h-[19px] rounded border border-[#CAA048]/60 bg-white/95 flex items-center justify-center overflow-hidden px-1">
                {signatureUrl && !signError ? (
                  <img
                    src={signatureUrl}
                    alt="Sign."
                    onError={() => setSignError(true)}
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <span className="text-[7px] font-bold text-[#051B3A] tracking-tight">
                    Sign.
                  </span>
                )}
              </div>
            </div>

            {/* Middle Column: Exact 7-Field Sequence */}
            <div className="flex-1 min-w-0 flex flex-col justify-center space-y-[1.5px] text-[7.5px] sm:text-[8.5px] text-white leading-tight">
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Name</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-white font-extrabold text-[10px] sm:text-[11px] truncate">
                  {name || '—'}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Designation</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-[#FAD465] font-bold truncate">
                  {designation || 'Member'}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Jurisdiction</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-white font-semibold truncate">
                  {jurisdiction || '—'}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">ID Code</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-white font-bold font-mono tracking-tight truncate">
                  {effectiveId}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Date of Birth</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-white font-semibold truncate">
                  {dateOfBirth || '—'}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Valid Upto</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-emerald-300 font-bold truncate">
                  {validUpto || 'Lifetime / Active'}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="text-white/80 font-medium w-[54px] sm:w-[60px] shrink-0">Address</span>
                <span className="text-white/80 mr-1">:</span>
                <span className="text-white/95 font-medium truncate">
                  {address || '—'}
                </span>
              </div>
            </div>

            {/* Right Column: Scannable QR Code Matrix */}
            <div
              onClick={handleQrClick}
              className="flex flex-col items-center shrink-0 cursor-pointer group"
              title="Click or scan QR to verify on hrsjm.org/verify"
            >
              <div className="bg-white p-1 rounded-lg shadow-md w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg
                  width="100%"
                  height="100%"
                  viewBox={`-4 -4 ${qrSize + 8} ${qrSize + 8}`}
                  shapeRendering="crispEdges"
                  className="block"
                >
                  <rect x="-4" y="-4" width={qrSize + 8} height={qrSize + 8} fill="#FFFFFF" />
                  {qrMatrix.map((row: boolean[], r: number) =>
                    row.map((filled: boolean, c: number) =>
                      filled ? (
                        <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#000000" />
                      ) : null
                    )
                  )}
                </svg>
              </div>
              <span className="text-white text-[7px] sm:text-[8px] font-medium tracking-tight mt-1 text-center opacity-90 group-hover:text-[#FAD465]">
                Tap to View
              </span>
            </div>
          </div>
        </div>

        {/* ════════════════ BACK FACE (Regulatory, Address & Barcode) ════════════════ */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border border-[#CAA048]/45 flex flex-col justify-between bg-[#06214A] p-3.5 sm:p-4 text-white"
          style={{
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div className="border-b border-[#CAA048]/30 pb-1 text-center">
            <div className="text-[9.5px] sm:text-[10px] font-extrabold tracking-wider text-[#FAD465] uppercase">
              Central Registry &amp; Verification
            </div>
            <div className="text-[7.5px] sm:text-[8px] text-slate-300">
              National Secretariat, New Delhi, India • Regd. Act XXI of 1860
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 my-auto py-1">
            <div className="col-span-2 text-[7.5px] sm:text-[8px] text-slate-200 space-y-1">
              <div className="font-bold text-[#E5B842] uppercase text-[8px]">Terms &amp; Mandate</div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                <li>Certifies official membership in HRSJM.</li>
                <li>Address: {address || '—'}</li>
                <li>Non-transferable; verify at hrsjm.org/verify</li>
              </ul>
              <div className="pt-0.5 flex items-center gap-1.5 text-[7.5px] text-[#FAD465]">
                <Phone size={9} />
                <span>Helpline: +91 11 2345 6789</span>
              </div>
            </div>

            <div
              onClick={handleQrClick}
              className="flex flex-col items-center justify-center cursor-pointer group"
              title="Click or scan QR to verify"
            >
              <div className="bg-white p-1 rounded-md shadow-sm w-12 h-12 flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg
                  width="100%"
                  height="100%"
                  viewBox={`-4 -4 ${qrSize + 8} ${qrSize + 8}`}
                  shapeRendering="crispEdges"
                  className="block"
                >
                  <rect x="-4" y="-4" width={qrSize + 8} height={qrSize + 8} fill="#FFFFFF" />
                  {qrMatrix.map((row: boolean[], r: number) =>
                    row.map((filled: boolean, c: number) =>
                      filled ? (
                        <rect key={`back-${r}-${c}`} x={c} y={r} width="1" height="1" fill="#000000" />
                      ) : null
                    )
                  )}
                </svg>
              </div>
              <span className="text-[6.5px] text-[#FAD465] mt-1 font-semibold uppercase tracking-wider">
                Verify Online
              </span>
            </div>
          </div>

          <div className="bg-white rounded-md px-2 py-1 flex items-center justify-center mb-1">
            <BarcodeSvg
              value={effectiveId}
              format="CODE128"
              width={1.1}
              height={16}
              fontSize={7.5}
              displayValue={true}
              lineColor="#031735"
              textColor="#031735"
            />
          </div>

          <div className="border-t border-[#CAA048]/30 pt-1 flex items-center justify-between text-[7.5px] text-slate-300">
            <span className="font-mono text-[#FAD465] font-bold">ID: {effectiveId}</span>
            <span className="italic">National President • HRSJM</span>
          </div>
        </div>
      </div>
    </div>
  );
};
