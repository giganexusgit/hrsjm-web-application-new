import { apiClient } from '../../../services/apiClient';
import { ENDPOINTS } from '../../../api/endpoints';
import { downloadOfficialDonationReceiptPdf } from '../../admin/donations/utils/donationReceiptGenerator';
import type {
  CashfreeOrderSession,
  CashfreeVerifyResponse,
  CreateDonationOrderParams,
  CreateMembershipOrderParams,
  PaymentReceiptDetails,
} from '../types/payment.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanPhone(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? digits : '9876543210';
}

function cleanEmail(email?: string): string {
  const e = (email || '').trim().toLowerCase();
  return e.includes('@') && e.includes('.') ? e : 'contact@hrsjm.org';
}

function getHttpsReturnUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin.startsWith('https://')) {
    return `${window.location.origin}/?cashfree_callback=true&order_id={order_id}`;
  }
  const publicUrl = (import.meta.env.VITE_PUBLIC_APP_URL || 'https://app.hrsjm.org').replace(/\/+$/, '');
  return `${publicUrl}/?cashfree_callback=true&order_id={order_id}`;
}

/**
 * Loads the Cashfree Web JS SDK v3 dynamically if not already loaded via script tag
 */
export async function loadCashfreeWebSdk(): Promise<any> {
  if (typeof window === 'undefined') return null;

  const win = window as any;
  if (win.Cashfree) return win.Cashfree;

  const existing =
    document.getElementById('cashfree-js-sdk') ||
    document.querySelector('script[src*="cashfree.com/js/v3/cashfree.js"]');
  if (existing) {
    return new Promise((resolve) => {
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        if (win.Cashfree) {
          clearInterval(interval);
          resolve(win.Cashfree);
        } else if (attempts > 60) {
          clearInterval(interval);
          resolve(win.Cashfree || null);
        }
      }, 50);
    });
  }

  return new Promise((resolve) => {
    try {
      const script = document.createElement('script');
      script.id = 'cashfree-js-sdk';
      script.crossOrigin = 'anonymous';
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.onload = () => resolve(win.Cashfree || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);

      setTimeout(() => resolve(win.Cashfree || null), 4000);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Cashfree Payment Gateway Service for Web Application
 */
export const cashfreeService = {
  /**
   * 1. Initiates Cashfree order for Cause or Donation
   */
  async createDonationOrder(params: CreateDonationOrderParams): Promise<CashfreeOrderSession> {
    const validUserId = params.userId && UUID_REGEX.test(params.userId.trim()) ? params.userId.trim() : undefined;
    const phone = cleanPhone(params.donorMobile);
    const email = cleanEmail(params.donorEmail);
    const name = (params.donorName || 'HRSJM Supporter').trim();
    const returnUrl = getHttpsReturnUrl();

    const payload = {
      purpose: 'donation' as const,
      amount: params.amount,
      customer_name: name,
      customer_phone: phone,
      customer_email: email,
      user_id: validUserId,
      event_id: params.eventId,
      order_note: params.eventId
        ? `Event Donation: ${params.cause}`
        : params.panNumber
          ? `Donation for ${params.cause} (80G PAN: ${params.panNumber})`
          : `Donation for ${params.cause}`,
      return_url: returnUrl,
    };

    const res = await apiClient.post<CashfreeOrderSession>(ENDPOINTS.payments.cashfreeOrders, payload);
    const session = (res as any)?.data || res;
    if (!session?.order_id || !session?.payment_session_id) {
      throw new Error('Unable to initialize Cashfree payment order. Please try again.');
    }
    return session;
  },

  /**
   * 2. Initiates Cashfree order for Membership Application or Renewal
   */
  async createMembershipOrder(params: CreateMembershipOrderParams): Promise<CashfreeOrderSession> {
    const validUserId = params.userId && UUID_REGEX.test(params.userId.trim()) ? params.userId.trim() : undefined;
    const phone = cleanPhone(params.customerMobile);
    const email = cleanEmail(params.customerEmail);
    const name = (params.customerName || 'HRSJM Member Applicant').trim();
    const returnUrl = getHttpsReturnUrl();

    // Validate that reference_id is a valid UUID; non-UUID string identifiers
    // (such as post category slugs or tracking codes) cause PostgreSQL UUID query syntax errors in the backend.
    const validReferenceId =
      params.applicationId && UUID_REGEX.test(params.applicationId.trim())
        ? params.applicationId.trim()
        : params.membershipPaymentId && UUID_REGEX.test(params.membershipPaymentId.trim())
          ? params.membershipPaymentId.trim()
          : undefined;

    const payload = {
      purpose: 'membership' as const,
      amount: params.amount,
      customer_name: name,
      customer_phone: phone,
      customer_email: email,
      user_id: validUserId,
      reference_id: validReferenceId,
      order_note: params.membershipType || 'Membership Accreditation Fee',
      return_url: returnUrl,
    };

    const res = await apiClient.post<CashfreeOrderSession>(ENDPOINTS.payments.cashfreeOrders, payload);
    const session = (res as any)?.data || res;
    if (!session?.order_id || !session?.payment_session_id) {
      throw new Error('Unable to initialize Cashfree membership payment order. Please try again.');
    }
    return session;
  },

  /**
   * 3. Server-side payment verification
   */
  async verifyOrder(orderId: string): Promise<CashfreeVerifyResponse> {
    try {
      const res = await apiClient.get<any>(ENDPOINTS.payments.cashfreeVerify(orderId));
      const data = res?.data || res;
      if (
        data &&
        (data.verified ||
          data.status === 'SUCCESS' ||
          data.payment_status === 'SUCCESS' ||
          data.order_status === 'PAID')
      ) {
        return {
          ...data,
          verified: true,
          status: 'SUCCESS',
          order_id: data.order_id || orderId,
          transaction_id:
            data.transaction_id ||
            data.payment?.gateway_payment_id ||
            data.payment?.transaction_id ||
            orderId,
          receipt_number:
            data.receipt_number ||
            data.receipt?.receipt_number,
          paid_at: data.paid_at || data.payment?.payment_date || new Date().toISOString(),
          payment_method: data.payment_method || data.payment?.payment_method || 'CASHFREE',
        };
      }
      return {
        verified: false,
        status: data?.status || 'FAILED',
        order_id: orderId,
        message: data?.message || 'Payment not completed or unverified.',
      };
    } catch (err: any) {
      console.warn('Backend Cashfree verifyOrder error:', err);
      return {
        verified: false,
        status: 'FAILED',
        order_id: orderId,
        message: err?.message || 'Payment verification failed. Please check your banking app or contact support.',
      };
    }
  },

  /**
   * 4. Launches Cashfree Drop-in Checkout overlay safely
   */
  async launchCashfreeCheckout(
    session: CashfreeOrderSession,
    onSuccess: (verifyRes: CashfreeVerifyResponse) => void,
    onClose?: () => void,
  ): Promise<void> {
    if (typeof window === 'undefined') return;

    if (!session?.payment_session_id || session.payment_session_id.startsWith('session_mock_')) {
      throw new Error('Invalid payment gateway session. Please try again.');
    }

    const CashfreeFactory = await loadCashfreeWebSdk();
    if (!CashfreeFactory) {
      throw new Error('Could not load Cashfree Payment Gateway SDK. Please check your internet connection or disable script blockers.');
    }

    const mode = session.environment === 'PRODUCTION' ? 'production' : 'sandbox';
    const cashfree = CashfreeFactory({ mode });

    const verifyWithRetry = async (orderId: string): Promise<CashfreeVerifyResponse> => {
      const maxAttempts = 4;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const res = await this.verifyOrder(orderId);
        if (res.status === 'SUCCESS' || res.verified) {
          return res;
        }
        const upper = String(res.status || '').toUpperCase();
        if (upper !== 'PENDING' && upper !== 'ACTIVE' && attempt >= 1) {
          return res;
        }
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
      return this.verifyOrder(orderId);
    };

    const result = await cashfree.checkout({
      paymentSessionId: session.payment_session_id,
      redirectTarget: '_modal',
    });

    if (result?.error) {
      console.warn('[Cashfree] Checkout closed or reported error:', result.error);
    }

    // Strictly verify payment status server-side (with short retry for async gateway settlement)
    const verified = await verifyWithRetry(session.order_id);
    if (verified.status === 'SUCCESS' || verified.verified) {
      onSuccess(verified);
    } else {
      onClose?.();
    }
  },

  /**
   * Opens Cashfree hosted checkout in a dedicated tab when explicitly requested from the modal.
   */
  openHostedCashfreePage(
    paymentSessionId: string,
    target = '_blank',
    environment: 'SANDBOX' | 'PRODUCTION' = 'PRODUCTION',
  ): void {
    if (typeof document === 'undefined' || !paymentSessionId) return;
    const isSandbox = environment === 'SANDBOX';
    const actionUrl = isSandbox
      ? 'https://sandbox.cashfree.com/pg/view/sessions/checkout'
      : 'https://api.cashfree.com/pg/view/sessions/checkout';
    try {
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = actionUrl;
      form.target = target;

      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'payment_session_id';
      input.value = paymentSessionId;
      form.appendChild(input);

      const reqInput = document.createElement('input');
      reqInput.type = 'hidden';
      reqInput.name = 'x_request_id';
      reqInput.value = 'x_request_id_form_atom';
      form.appendChild(reqInput);

      document.body.appendChild(form);
      form.submit();
      setTimeout(() => {
        if (form.parentNode) form.parentNode.removeChild(form);
      }, 2000);
    } catch {
      const baseFallback = isSandbox
        ? 'https://sandbox.cashfree.com/pg/view/sessions/checkout'
        : 'https://payments.cashfree.com/order/';
      window.open(`${baseFallback}#${encodeURIComponent(paymentSessionId)}`, target);
    }
  },

  /**
   * 5. Download Official 80G Donation Receipt PDF
   */
  downloadDonationReceiptPdf(receipt: PaymentReceiptDetails): void {
    downloadOfficialDonationReceiptPdf({
      id: receipt.orderId || receipt.receiptNumber,
      receiptNumber: receipt.receiptNumber,
      receiptDate: receipt.paidAt || new Date().toISOString(),
      donorName: receipt.donorName,
      donorMobile: receipt.donorMobile,
      donorEmail: receipt.donorEmail,
      donorPan: receipt.panNumber,
      cause: receipt.purposeTitle || 'General Humanitarian Relief',
      amount: receipt.amount,
      paymentMethod: receipt.paymentMethod || 'Cashfree Payment Gateway (Online)',
      transactionId: receipt.transactionId,
      status: receipt.status || 'PAID',
      source: 'Website Official Portal',
    });
  },

  /**
   * 6. Download Official Membership Application Receipt Slip
   */
  downloadMembershipApplicationPdf(receipt: PaymentReceiptDetails): void {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Application Receipt — ${receipt.applicationId || receipt.orderId}</title>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; margin: 0; padding: 30px; color: #06294D; background: #FFF; }
    .receipt-box { max-width: 680px; margin: 0 auto; border: 2px solid #06294D; border-radius: 12px; padding: 24px; }
    .header { text-align: center; border-bottom: 2px solid #FAD465; padding-bottom: 14px; margin-bottom: 16px; }
    .title { font-family: 'Playfair Display', Georgia, serif; font-size: 20px; font-weight: 800; color: #06294D; margin: 0; }
    .sub { font-size: 11px; color: #718096; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.08em; }
    .badge { display: inline-block; background: #EDF2F7; border: 1px solid #DBE5EE; color: #06294D; padding: 4px 12px; border-radius: 999px; font-size: 10px; font-weight: 700; margin-top: 8px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0; font-size: 12px; }
    .cell { background: #FAF7F0; padding: 10px 14px; border-radius: 8px; border: 1px solid #DCE4EC; }
    .cell-label { font-size: 10px; text-transform: uppercase; color: #718096; font-weight: 700; }
    .cell-val { font-size: 13px; font-weight: 700; color: #0B2F52; margin-top: 2px; }
    .amount-box { background: #06294D; color: #FFFFFF; padding: 16px; border-radius: 8px; text-align: center; margin: 16px 0; }
    .amount-val { font-size: 26px; font-weight: 800; color: #FAD465; }
    .footer { text-align: center; font-size: 10.5px; color: #718096; margin-top: 20px; border-top: 1px solid #DCE4EC; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="receipt-box">
    <div class="header">
      <h1 class="title">Human Rights And Social Justice Mission</h1>
      <div class="sub">National Accreditation Directorate • Membership Registration Registry</div>
      <div class="badge">OFFICIAL MEMBERSHIP ENROLLMENT & PAYMENT SLIP</div>
    </div>

    <div class="amount-box">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#DBE5EE;">Accreditation Fee Paid</div>
      <div class="amount-val">₹${receipt.amount.toLocaleString('en-IN')}</div>
      <div style="font-size:11px;color:#FAD465;margin-top:2px;">(Statutory Membership Term Fee)</div>
    </div>

    <div class="grid">
      <div class="cell">
        <div class="cell-label">Application Number</div>
        <div class="cell-val" style="color:#06294D;font-family:monospace;">${receipt.applicationId || 'HRSJM-APP-PENDING'}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Cashfree Order ID</div>
        <div class="cell-val" style="font-family:monospace;font-size:11.5px;">${receipt.orderId}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Applicant Name</div>
        <div class="cell-val">${receipt.donorName}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Applicant Mobile</div>
        <div class="cell-val">${receipt.donorMobile || 'CONFIRMED'}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Designated Post</div>
        <div class="cell-val">${receipt.purposeTitle}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Gateway Transaction Reference</div>
        <div class="cell-val" style="font-family:monospace;font-size:11.5px;">${receipt.transactionId}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Submission Date</div>
        <div class="cell-val">${new Date(receipt.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
      </div>
      <div class="cell">
        <div class="cell-label">Verification Status</div>
        <div class="cell-val" style="color:#16A34A;">PAID & VERIFIED (CASHFREE)</div>
      </div>
    </div>

    <div class="footer">
      <div>Your application is successfully lodged with the Central Scrutiny Committee. Keep this slip for identity verification.</div>
      <div style="margin-top:4px;">National Secretariat, New Delhi • Helpline: +91 11 2345 6789</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (win) {
      win.focus();
      setTimeout(() => {
        try {
          win.print();
        } catch {
          // ignore
        }
      }, 500);
    }
  },
};

