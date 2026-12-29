import { generateQrMatrix } from '@/features/admin/profile/utils/qrGenerator';
import { generateCode128BModules } from '@/components/common/BarcodeSvg';
import { getPublicVerificationUrl } from '@/utils/verificationUrl';
import idCardBg from '@/assets/id_card_bg.png';
import hrsjmLogo from '@/assets/hrsjm_logo.png';

export interface OfficialIdCardPrintData {
  name: string;
  designation: string;
  jurisdiction: string;
  idCode: string;
  dateOfBirth: string;
  validUpto: string;
  address: string;
  photoUrl?: string | null;
  signatureUrl?: string | null;
  status?: string;
}

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatOfficialIdCardClipboardText(data: OfficialIdCardPrintData): string {
  return [
    `Name : ${data.name || '—'}`,
    `Designation : ${data.designation || 'Member'}`,
    `Jurisdiction : ${data.jurisdiction || 'National / District'}`,
    `ID Code : ${data.idCode || '—'}`,
    `Date of Birth : ${data.dateOfBirth || '—'}`,
    `Valid Upto : ${data.validUpto || 'Lifetime / Active'}`,
    `Address : ${data.address || '—'}`,
    `Photo : ${data.photoUrl ? data.photoUrl : 'Not Uploaded'}`,
    `Sign. : ${data.signatureUrl ? data.signatureUrl : 'Authorized Signatory'}`,
  ].join('\n');
}

/**
 * Single canonical print layout for ALL HRSJM ID cards across Admin, Member, and Seeker portals.
 * Prints the Navy & Gold Smart Card (Front & Back) + the 9-field Printing Vendor Specification Sheet.
 */
export function printOfficialIdCardSheet(data: OfficialIdCardPrintData): void {
  const printWindow = window.open('', '_blank', 'width=920,height=960');
  if (!printWindow) {
    window.print();
    return;
  }

  const effectiveId = (data.idCode || 'HRSJM-00001').trim();
  const vUrl = getPublicVerificationUrl(effectiveId);
  const qrMatrix = generateQrMatrix(vUrl, 25);
  const qrSize = qrMatrix.length || 21;
  const qrSvg = `<svg viewBox="-4 -4 ${qrSize + 8} ${qrSize + 8}" width="58" height="58" style="display:block;">
    <rect x="-4" y="-4" width="${qrSize + 8}" height="${qrSize + 8}" fill="#FFFFFF"/>
    ${qrMatrix
      .map((row, r) =>
        row
          .map((filled, c) =>
            filled ? `<rect x="${c}" y="${r}" width="1" height="1" fill="#000000"/>` : ''
          )
          .join('')
      )
      .join('')}
  </svg>`;

  const barcodeModules = generateCode128BModules(effectiveId);
  const barWidth = Math.max(barcodeModules.length * 1.3, 120);
  const barSvg = `<svg viewBox="0 0 ${barWidth} 28" width="180" height="28" style="display:block;margin:0 auto;">
    <rect width="${barWidth}" height="28" fill="#FFFFFF"/>
    ${barcodeModules
      .map((isBar, idx) =>
        isBar ? `<rect x="${idx * 1.3}" y="0" width="1.3" height="18" fill="#000000"/>` : ''
      )
      .join('')}
    <text x="${barWidth / 2}" y="26" font-size="8" font-family="monospace" font-weight="bold" text-anchor="middle" fill="#031735">${escapeHtml(effectiveId)}</text>
  </svg>`;

  const initials = (data.name || 'HR')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const statusText = data.status || 'Active';

  const html = `<!DOCTYPE html>
<html>
  <head>
    <title>HRSJM Official ID Card - ${escapeHtml(data.name)} (${escapeHtml(effectiveId)})</title>
    <style>
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
      @page { size: A4 portrait; margin: 12mm; }
      body { font-family: 'Inter', Arial, sans-serif; margin: 0; padding: 16px; color: #031735; background: #FFFFFF; }
      .page-title { font-size: 16px; font-weight: 800; color: #031735; text-align: center; text-transform: uppercase; letter-spacing: 0.04em; margin: 0 0 4px; }
      .page-sub { font-size: 12px; color: #64748B; text-align: center; margin-bottom: 20px; }
      .cards-row { display: flex; gap: 20px; justify-content: center; flex-wrap: wrap; margin-bottom: 24px; }
      .smart-card { width: 356px; height: 224px; border-radius: 14px; border: 1.5px solid #CAA048; position: relative; overflow: hidden; background-color: #031735; color: #FFFFFF; page-break-inside: avoid; }
      .front-card { background-image: url('${idCardBg}'); background-size: cover; background-position: center; }
      .cream-header { position: absolute; top: 0; left: 0; width: 72%; height: 30%; background: #FAF5EA; border-bottom: 1.5px solid #CAA048; border-right: 1.5px solid #CAA048; border-bottom-right-radius: 20px; display: flex; align-items: center; gap: 8px; padding: 0 12px; }
      .cream-header img { width: 32px; height: 32px; object-fit: contain; }
      .org-short { font-family: Georgia, serif; font-size: 12px; font-weight: 800; color: #051B3A; line-height: 1; }
      .org-en { font-size: 6.5px; font-weight: 800; color: #051B3A; text-transform: uppercase; margin-top: 2px; }
      .org-hi { font-size: 7px; font-weight: 700; color: #051B3A; margin-top: 1px; }
      .status-pill { position: absolute; top: 10px; right: 12px; background: #1E6539; color: #FFFFFF; font-size: 9px; font-weight: 700; padding: 2px 9px; border-radius: 99px; }
      .front-body { position: absolute; bottom: 0; left: 0; right: 0; height: 70%; padding: 8px 12px 10px; display: flex; align-items: center; gap: 10px; }
      .left-col { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 58px; flex-shrink: 0; }
      .photo-frame { width: 56px; height: 68px; border-radius: 8px; border: 1.5px solid #CAA048; background: #0A2550; color: #F6B819; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; overflow: hidden; }
      .photo-frame img { width: 100%; height: 100%; object-fit: cover; }
      .sign-frame { width: 56px; height: 18px; border-radius: 4px; border: 1px solid #CAA048; background: #FFFFFF; color: #051B3A; display: flex; align-items: center; justify-content: center; font-size: 7px; font-weight: 700; overflow: hidden; }
      .sign-frame img { max-width: 100%; max-height: 100%; object-fit: contain; }
      .info-col { flex: 1; min-width: 0; font-size: 8px; line-height: 1.35; }
      .info-row { display: flex; align-items: baseline; margin-bottom: 1.5px; }
      .info-k { width: 56px; flex-shrink: 0; color: rgba(255,255,255,0.82); }
      .info-c { margin-right: 4px; color: rgba(255,255,255,0.82); }
      .info-v { font-weight: 600; color: #FFFFFF; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .qr-col { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
      .qr-box { background: #FFFFFF; padding: 3px; border-radius: 8px; }
      .back-card { background: #06214A; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; }
      .vendor-box { max-width: 732px; margin: 0 auto; border: 1.5px solid #031735; border-radius: 10px; overflow: hidden; page-break-inside: avoid; }
      .vendor-head { background: #031735; color: #FAD465; padding: 9px 14px; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { padding: 8px 14px; border-bottom: 1px solid #E2E8F0; text-align: left; vertical-align: middle; }
      th { width: 165px; background: #F8FAFC; color: #031735; font-weight: 700; }
      .media-preview { max-height: 70px; max-width: 140px; border-radius: 6px; border: 1px solid #CBD5E1; object-fit: cover; }
    </style>
  </head>
  <body>
    <h1 class="page-title">Human Rights and Social Justice Mission</h1>
    <div class="page-sub">Official Smart ID Card &amp; Printing Vendor Specification Sheet</div>

    <div class="cards-row">
      <!-- FRONT -->
      <div class="smart-card front-card">
        <div class="cream-header">
          <img src="${hrsjmLogo}" alt="HRSJM" />
          <div>
            <div class="org-short">HRSJM</div>
            <div class="org-en">HUMAN RIGHTS AND SOCIAL JUSTICE MISSION</div>
            <div class="org-hi">मानव अधिकार एवं सामाजिक न्याय मिशन</div>
          </div>
        </div>
        <div class="status-pill">${escapeHtml(statusText)}</div>
        <div class="front-body">
          <div class="left-col">
            <div class="photo-frame">
              ${data.photoUrl ? `<img src="${escapeHtml(data.photoUrl)}" alt="Photo" />` : escapeHtml(initials)}
            </div>
            <div class="sign-frame">
              ${data.signatureUrl ? `<img src="${escapeHtml(data.signatureUrl)}" alt="Sign." />` : 'Sign.'}
            </div>
          </div>
          <div class="info-col">
            <div class="info-row"><span class="info-k">Name</span><span class="info-c">:</span><span class="info-v" style="font-size:9.5px;font-weight:800;">${escapeHtml(data.name)}</span></div>
            <div class="info-row"><span class="info-k">Designation</span><span class="info-c">:</span><span class="info-v" style="color:#FAD465;font-weight:700;">${escapeHtml(data.designation)}</span></div>
            <div class="info-row"><span class="info-k">Jurisdiction</span><span class="info-c">:</span><span class="info-v">${escapeHtml(data.jurisdiction)}</span></div>
            <div class="info-row"><span class="info-k">ID Code</span><span class="info-c">:</span><span class="info-v" style="font-family:monospace;">${escapeHtml(effectiveId)}</span></div>
            <div class="info-row"><span class="info-k">Date of Birth</span><span class="info-c">:</span><span class="info-v">${escapeHtml(data.dateOfBirth)}</span></div>
            <div class="info-row"><span class="info-k">Valid Upto</span><span class="info-c">:</span><span class="info-v" style="color:#86EFAC;">${escapeHtml(data.validUpto)}</span></div>
            <div class="info-row"><span class="info-k">Address</span><span class="info-c">:</span><span class="info-v">${escapeHtml(data.address)}</span></div>
          </div>
          <div class="qr-col">
            <div class="qr-box">${qrSvg}</div>
            <span style="font-size:7px;color:#FFFFFF;margin-top:3px;">Tap to View</span>
          </div>
        </div>
      </div>

      <!-- BACK -->
      <div class="smart-card back-card">
        <div style="border-bottom:1px solid rgba(202,160,72,0.35);padding-bottom:4px;text-align:center;">
          <div style="font-size:9.5px;font-weight:800;color:#FAD465;text-transform:uppercase;letter-spacing:0.05em;">Central Registry &amp; Verification</div>
          <div style="font-size:7.5px;color:#CBD5E1;">National Secretariat, New Delhi, India • Regd. Act XXI of 1860</div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:7.5px;color:#E2E8F0;line-height:1.4;">
          <div style="flex:1;">
            <div style="color:#E5B842;font-weight:700;text-transform:uppercase;margin-bottom:2px;">Terms &amp; Mandate</div>
            <div>• Certifies official membership in HRSJM.</div>
            <div>• Address: ${escapeHtml(data.address)}</div>
            <div>• Non-transferable; verify at hrsjm.org/verify</div>
            <div style="color:#FAD465;margin-top:3px;">Helpline: +91 11 2345 6789</div>
          </div>
          <div class="qr-box">${qrSvg}</div>
        </div>
        <div style="background:#FFFFFF;border-radius:6px;padding:3px 6px;">${barSvg}</div>
        <div style="border-top:1px solid rgba(202,160,72,0.35);padding-top:4px;display:flex;justify-content:space-between;font-size:7.5px;color:#CBD5E1;">
          <span style="font-family:monospace;color:#FAD465;font-weight:700;">ID: ${escapeHtml(effectiveId)}</span>
          <span style="font-style:italic;">National President • HRSJM</span>
        </div>
      </div>
    </div>

    <!-- PRINTING VENDOR DETAILS TABLE (EXACT 9-FIELD SEQUENCE) -->
    <div class="vendor-box">
      <div class="vendor-head">ID Printing Details (For Printing Vendor)</div>
      <table>
        <tr><th>Name :</th><td>${escapeHtml(data.name)}</td></tr>
        <tr><th>Designation :</th><td>${escapeHtml(data.designation)}</td></tr>
        <tr><th>Jurisdiction :</th><td>${escapeHtml(data.jurisdiction)}</td></tr>
        <tr><th>ID Code :</th><td style="font-family:monospace;font-weight:700;">${escapeHtml(effectiveId)}</td></tr>
        <tr><th>Date of Birth :</th><td>${escapeHtml(data.dateOfBirth)}</td></tr>
        <tr><th>Valid Upto :</th><td>${escapeHtml(data.validUpto)}</td></tr>
        <tr><th>Address :</th><td>${escapeHtml(data.address)}</td></tr>
        <tr>
          <th>Photo</th>
          <td>${data.photoUrl ? `<img src="${escapeHtml(data.photoUrl)}" class="media-preview" alt="Photo" />` : 'Not Uploaded'}</td>
        </tr>
        <tr>
          <th>Sign.</th>
          <td>${data.signatureUrl ? `<img src="${escapeHtml(data.signatureUrl)}" class="media-preview" alt="Sign." />` : 'Authorized Signatory'}</td>
        </tr>
      </table>
    </div>

    <script>
      window.onload = function() { window.print(); };
    </script>
  </body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
