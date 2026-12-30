import { useSyncExternalStore } from 'react';
import type {
  MemberProfile,
  MemberStatus,
  MemberPassbookEntry,
} from '../types/member.types';
import {
  INITIAL_DEV_MEMBER,
  MEMBER_RENEWAL_PACKAGES,
  INITIAL_MEMBER_PASSBOOK,
} from '../data/memberFixtures';
import { memberService, type UpdateProfilePayload } from '../services/memberService';
import { authStore } from '@/features/auth/store/authStore';

const STORAGE_KEY = 'hrsjm_active_member';
const PASSBOOK_STORAGE_KEY = 'hrsjm_member_passbook_data';

export const calculateDaysRemaining = (validUptoStr: string): number => {
  if (!validUptoStr) return 0;
  const target = new Date(validUptoStr).getTime();
  const now = new Date().getTime();
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return diffDays;
};

class MemberStore {
  private member: MemberProfile;
  private passbook: MemberPassbookEntry[];
  private listeners: Set<() => void> = new Set();
  private version = 0;
  private isLoading = false;
  private error: string | null = null;
  private hasFetched = false;
  private isFetching = false;

  constructor() {
    this.member = this.loadPersistedMember();
    this.passbook = this.loadPersistedPassbook();
    this.recalculateValidity();
  }

  private loadPersistedMember(): MemberProfile {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.membershipNumber) {
            return parsed;
          }
        }
      }
    } catch {
      // LocalStorage error fallback
    }

    const base = { ...INITIAL_DEV_MEMBER };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const userRaw = window.localStorage.getItem('hrsjm_user_profile');
        if (userRaw) {
          const u = JSON.parse(userRaw);
          if (u.full_name) base.fullName = u.full_name;
          if (u.email) base.email = u.email;
          if (u.mobile_number) base.phone = u.mobile_number;
          if ('avatar' in u) base.avatarUrl = u.avatar || '';
          if (u.dob || u.date_of_birth) base.dob = u.dob || u.date_of_birth;
          base.membershipNumber = u.membership_number || 'PENDING VERIFICATION';
          if (u.state || u.city) {
            base.address = {
              ...base.address,
              ...(u.state ? { state: u.state } : {}),
              ...(u.city ? { city: u.city } : {}),
            };
          }
        }
      }
    } catch {
      // ignore
    }

    return base;
  }

  private persistMember(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.member));
      }
    } catch {
      // Ignore localStorage errors
    }
  }

  private loadPersistedPassbook(): MemberPassbookEntry[] {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(PASSBOOK_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      }
    } catch {
      // Fallback
    }
    return [...INITIAL_MEMBER_PASSBOOK];
  }

  private persistPassbook(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PASSBOOK_STORAGE_KEY, JSON.stringify(this.passbook));
      }
    } catch {
      // Ignore
    }
  }

  private recalculateValidity(): void {
    if (!this.member.validUpto) {
      this.member.daysRemaining = 0;
      this.member.isExpired = this.member.status === 'EXPIRED';
      this.member.isExpiringSoon = this.member.status === 'EXPIRING_SOON';
      return;
    }

    const parsedTime = new Date(this.member.validUpto).getTime();
    if (Number.isNaN(parsedTime)) {
      this.member.daysRemaining = 0;
      this.member.isExpired = this.member.status === 'EXPIRED';
      this.member.isExpiringSoon = this.member.status === 'EXPIRING_SOON';
      return;
    }

    const days = calculateDaysRemaining(this.member.validUpto);
    this.member.daysRemaining = days;
    this.member.isExpired = days <= 0;
    this.member.isExpiringSoon = days > 0 && days <= 30;

    if (this.member.isExpired) {
      this.member.status = 'EXPIRED';
    } else if (this.member.isExpiringSoon) {
      this.member.status = 'EXPIRING_SOON';
    } else if (this.member.status === 'EXPIRED' || this.member.status === 'EXPIRING_SOON') {
      this.member.status = 'ACTIVE';
    }
  }

  public getSnapshot = (): number => {
    return this.version;
  };

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify(): void {
    this.version += 1;
    this.recalculateValidity();
    this.persistMember();
    this.persistPassbook();
    this.listeners.forEach((listener) => listener());
  }

  public getMember(): MemberProfile {
    return this.member;
  }

  public getPassbook(): MemberPassbookEntry[] {
    return this.passbook;
  }

  public getLoading(): boolean {
    return this.isLoading;
  }

  public getError(): string | null {
    return this.error;
  }

  /**
   * Fetches latest member and profile state from backend API (with single-flight guard)
   */
  public fetchMember = async (force = false): Promise<MemberProfile> => {
    if (this.isFetching) return this.member;
    if (this.hasFetched && !force) return this.member;

    this.isFetching = true;
    this.isLoading = true;
    this.error = null;

    try {
      const [membershipRes, userRes, impactRes, receiptsRes] = await Promise.allSettled([
        memberService.getOwnMembership(),
        memberService.getOwnProfile(),
        memberService.getOwnImpact(),
        memberService.getMyReceipts(100),
      ]);

      let changed = false;

      if (membershipRes.status === 'fulfilled' && membershipRes.value) {
        const memData = membershipRes.value.data || membershipRes.value;
        if (memData) {
          const rawJoinDate =
            memData.start_date ||
            memData.applied_at ||
            memData.created_at ||
            memData.valid_from;
          const rawValidUpto =
            memData.expiry_date ||
            memData.valid_until ||
            memData.valid_upto;

          this.member = {
            ...this.member,
            id: memData.id || this.member.id,
            membershipNumber: memData.membership_number || this.member.membershipNumber,
            applicationNumber: memData.application_number || this.member.applicationNumber,
            validFrom: rawJoinDate || this.member.validFrom,
            validUpto: rawValidUpto || this.member.validUpto,
            joiningDate: rawJoinDate || this.member.joiningDate,
            categoryTitle:
              memData.category?.name ||
              memData.application_data?.post_title ||
              memData.application_data?.category_title ||
              memData.category_title ||
              this.member.categoryTitle,
            status: (memData.status || this.member.status).toUpperCase() as MemberStatus,
          };
          changed = true;
        }
      }

      if (userRes.status === 'fulfilled' && userRes.value) {
        const uData = userRes.value.data || userRes.value;
        if (uData) {
          const hasExplicitAvatar = 'avatar' in uData || 'avatar_url' in uData;
          const resolvedAvatar = hasExplicitAvatar
            ? (uData.avatar ?? uData.avatar_url ?? '')
            : this.member.avatarUrl;
          const resolvedDob =
            uData.dob ?? uData.date_of_birth ?? this.member.dob;

          this.member = {
            ...this.member,
            fullName: uData.full_name || this.member.fullName,
            email: uData.email || this.member.email,
            phone: uData.mobile_number || uData.phone || this.member.phone,
            avatarUrl: resolvedAvatar,
            dob: resolvedDob,
            bloodGroup: uData.blood_group || this.member.bloodGroup,
          };
          changed = true;
        }
      }

      if (impactRes.status === 'fulfilled' && impactRes.value) {
        const impact = impactRes.value.data || impactRes.value;
        if (impact) {
          this.member = {
            ...this.member,
            stats: {
              ...this.member.stats,
              totalDonated: impact.totalDonations !== undefined ? Number(impact.totalDonations) : this.member.stats.totalDonated,
              donationCount: impact.causesSupported !== undefined ? Number(impact.causesSupported) : this.member.stats.donationCount,
              eventsAttended: impact.eventsAttended !== undefined ? Number(impact.eventsAttended) : this.member.stats.eventsAttended,
              ticketsCount: impact.complaintsSubmitted !== undefined ? Number(impact.complaintsSubmitted) : this.member.stats.ticketsCount,
            },
          };
          changed = true;
        }
      }

      if (receiptsRes.status === 'fulfilled' && receiptsRes.value) {
        const rawPayload = receiptsRes.value.data || receiptsRes.value;
        const receiptItems: any[] = Array.isArray(rawPayload?.items)
          ? rawPayload.items
          : Array.isArray(rawPayload)
            ? rawPayload
            : [];

        const mappedPassbook: MemberPassbookEntry[] = receiptItems.map((r: any) => {
          const rawType = String(r.receipt_type || '').toUpperCase();
          const mappedType: MemberPassbookEntry['type'] =
            rawType === 'DONATION' || r.donation_payment_id
              ? 'DONATION'
              : rawType === 'RENEWAL'
                ? 'MEMBERSHIP_RENEWAL'
                : rawType === 'EVENT'
                  ? 'EVENT_FEE'
                  : 'MEMBERSHIP_FEE';

          const rawMethod = String(
            r.payment_method ||
              r.donation_payment?.payment_method ||
              r.membership_payment?.payment_method ||
              'CASHFREE',
          ).toUpperCase();
          const paymentMethod: MemberPassbookEntry['paymentMethod'] =
            rawMethod === 'UPI' ||
            rawMethod === 'NET_BANKING' ||
            rawMethod === 'CREDIT_CARD' ||
            rawMethod === 'DEBIT_CARD' ||
            rawMethod === 'CASH'
              ? rawMethod
              : 'CASHFREE';

          const title =
            r.cause ||
            r.cause_name ||
            (mappedType === 'DONATION'
              ? 'Humanitarian Aid Contribution'
              : mappedType === 'MEMBERSHIP_RENEWAL'
                ? 'Membership Renewal Fee'
                : 'Annual Membership Fee');

          const txnId =
            r.transaction_id ||
            r.donation_payment?.gateway_payment_id ||
            r.donation_payment?.gateway_order_id ||
            r.membership_payment?.gateway_payment_id ||
            r.membership_payment?.gateway_order_id ||
            r.receipt_number ||
            r.id;

          return {
            id: String(r.id || r.receipt_number),
            receiptNumber: String(r.receipt_number || 'HRSJM-REC'),
            date: String(r.receipt_date || r.created_at || new Date().toISOString()),
            type: mappedType,
            title,
            description:
              r.notes ||
              r.donation_payment?.donation?.notes ||
              `Official ${mappedType.replace('_', ' ').toLowerCase()} receipt`,
            amount: Number(r.amount || 0),
            paymentMethod,
            transactionId: String(txnId),
            status: 'SUCCESS',
            has80GReceipt: Boolean(r.is_80g_eligible ?? mappedType === 'DONATION'),
            donorPan: r.pan_number || r.donation_payment?.donation?.pan_number || undefined,
            section80GRef: r.section_80g_ref || r.receipt_number || undefined,
          };
        });

        this.passbook = mappedPassbook;
        changed = true;
      }

      this.hasFetched = true;
      if (changed) {
        this.notify();
      }
    } catch (err: any) {
      this.error = err?.message || 'Could not sync with backend';
    } finally {
      this.isFetching = false;
      this.isLoading = false;
    }

    return this.member;
  };

  /**
   * Updates personal profile information
   */
  public updateProfile = async (payload: UpdateProfilePayload): Promise<boolean> => {
    const res = await memberService.updateOwnProfile(payload);
    const updatedUser: Record<string, any> | null = res?.data || res || null;

      const nextFullName =
        updatedUser?.full_name ??
        (payload.full_name !== undefined ? payload.full_name : this.member.fullName);
      const nextEmail =
        updatedUser?.email ??
        (payload.email !== undefined ? payload.email : this.member.email);
      const nextPhone =
        updatedUser?.mobile_number ??
        updatedUser?.phone ??
        (payload.phone !== undefined ? payload.phone : this.member.phone);
      const hasServerAvatar =
        updatedUser && ('avatar' in updatedUser || 'avatar_url' in updatedUser);
      const nextAvatar = hasServerAvatar
        ? (updatedUser?.avatar ?? updatedUser?.avatar_url ?? '')
        : payload.avatar !== undefined
          ? (payload.avatar ?? '')
          : this.member.avatarUrl;
      const nextDob =
        updatedUser && ('dob' in updatedUser || 'date_of_birth' in updatedUser)
          ? (updatedUser?.dob ?? updatedUser?.date_of_birth ?? '')
          : payload.dob !== undefined
            ? (payload.dob ?? '')
            : this.member.dob;

      this.member = {
        ...this.member,
        fullName: nextFullName,
        email: nextEmail,
        phone: nextPhone,
        avatarUrl: nextAvatar,
        dob: nextDob,
        bloodGroup: payload.blood_group !== undefined ? payload.blood_group : this.member.bloodGroup,
      };

      authStore.updateUserState({
        ...(nextFullName ? { full_name: nextFullName } : {}),
        ...(nextEmail ? { email: nextEmail } : {}),
        ...(nextPhone ? { mobile_number: nextPhone } : {}),
        ...(payload.avatar !== undefined || hasServerAvatar
          ? { avatar: nextAvatar || null, avatar_url: nextAvatar || null }
          : {}),
        ...(payload.dob !== undefined || (updatedUser && ('dob' in updatedUser || 'date_of_birth' in updatedUser))
          ? { date_of_birth: nextDob || null }
          : {}),
      });

    this.notify();
    return true;
  };

  /**
   * Extends membership validity (e.g. after renewal payment)
   */
  public extendValidity = (yearsToAdd: number = 1): void => {
    const currentEnd = new Date(this.member.validUpto);
    const baseDate = currentEnd.getTime() > Date.now() ? currentEnd : new Date();
    baseDate.setFullYear(baseDate.getFullYear() + yearsToAdd);

    this.member = {
      ...this.member,
      validUpto: baseDate.toISOString().split('T')[0],
      status: 'ACTIVE',
    };
    this.notify();
  };

  /**
   * Complete Membership Renewal workflow:
   * Extends validity, records passbook entry, updates status
   */
  public processRenewal = async (
    packageId: string,
    paymentMethod: 'UPI' | 'NET_BANKING' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'CASHFREE',
    gatewayTxnId?: string
  ): Promise<{ success: boolean; receipt: MemberPassbookEntry }> => {
    const pkg = MEMBER_RENEWAL_PACKAGES.find((p) => p.id === packageId) || MEMBER_RENEWAL_PACKAGES[0];
    
    // Extend validity
    this.extendValidity(pkg.durationYears);

    // If upgrading tier
    if (pkg.id === 'upgrade_state') {
      this.member.categoryTitle = 'State Unit Post Member';
      this.member.designation = 'State Executive Delegate';
    } else if (pkg.id === 'upgrade_life') {
      this.member.categoryTitle = 'National Life Patron';
      this.member.designation = 'National Life Patron';
    }

    const currentYear = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const receiptNumber = `HRSJM/REC/${currentYear}/${randomSuffix}`;
    const txnId = gatewayTxnId || `CF_REN_${Date.now()}`;

    const newReceipt: MemberPassbookEntry = {
      id: `tx-${Date.now()}`,
      receiptNumber,
      date: new Date().toISOString(),
      type: 'MEMBERSHIP_RENEWAL',
      title: `Membership Renewal - ${pkg.name}`,
      description: `Term extension of ${pkg.durationYears} year(s) for ${this.member.fullName} (${this.member.membershipNumber})`,
      amount: pkg.fee,
      paymentMethod,
      transactionId: txnId,
      status: 'SUCCESS',
      has80GReceipt: false,
    };

    this.passbook.unshift(newReceipt);
    this.notify();

    return { success: true, receipt: newReceipt };
  };

  /**
   * Records a Cause Donation and adds to member stats and passbook
   */
  public processDonation = async (
    causeTitle: string,
    amount: number,
    paymentMethod: 'UPI' | 'NET_BANKING' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'CASHFREE',
    donorPan?: string,
    gatewayTxnId?: string
  ): Promise<{ success: boolean; receipt: MemberPassbookEntry }> => {
    const currentYear = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const receiptNumber = `HRSJM/REC/${currentYear}/${randomSuffix}`;
    const txnId = gatewayTxnId || `CF_DON_${Date.now()}`;

    const newReceipt: MemberPassbookEntry = {
      id: `tx-${Date.now()}`,
      receiptNumber,
      date: new Date().toISOString(),
      type: 'DONATION',
      title: `Contribution to ${causeTitle}`,
      description: `Philanthropic donation towards human rights advocacy and victim relief`,
      amount,
      paymentMethod,
      transactionId: txnId,
      status: 'SUCCESS',
      has80GReceipt: true,
      donorPan: donorPan || undefined,
      section80GRef: `AAATH1234F${currentYear}${randomSuffix}`,
    };

    this.member.stats.totalDonated += amount;
    this.member.stats.donationCount += 1;
    this.passbook.unshift(newReceipt);
    this.notify();

    return { success: true, receipt: newReceipt };
  };

  /**
   * Developer helper to switch between Active, Expiring, and Expired states
   */
  public setDevMemberState = (mode: 'active' | 'expiring' | 'expired'): void => {
    const daysByMode: Record<'active' | 'expiring' | 'expired', number> = {
      active: 56,
      expiring: 18,
      expired: -36,
    };
    const targetExpiry = new Date(Date.now() + daysByMode[mode] * 24 * 60 * 60 * 1000);
    const fallbackJoin = new Date(targetExpiry);
    fallbackJoin.setFullYear(fallbackJoin.getFullYear() - 1);

    this.member = {
      ...this.member,
      membershipNumber: this.member.membershipNumber || 'HRSJM-DEV-0001',
      fullName: this.member.fullName || 'HRSJM Member',
      validFrom: this.member.validFrom || fallbackJoin.toISOString(),
      joiningDate: this.member.joiningDate || fallbackJoin.toISOString(),
      validUpto: targetExpiry.toISOString(),
      status:
        mode === 'active'
          ? 'ACTIVE'
          : mode === 'expiring'
          ? 'EXPIRING_SOON'
          : 'EXPIRED',
    };
    this.notify();
  };
}

export const memberStore = new MemberStore();

/**
 * Custom React hook to subscribe to member state
 */
export const useCurrentMember = () => {
  useSyncExternalStore(memberStore.subscribe, memberStore.getSnapshot, memberStore.getSnapshot);
  return {
    member: memberStore.getMember(),
    passbook: memberStore.getPassbook(),
    loading: memberStore.getLoading(),
    error: memberStore.getError(),
    fetchMember: memberStore.fetchMember,
    updateProfile: memberStore.updateProfile,
    extendValidity: memberStore.extendValidity,
    processRenewal: memberStore.processRenewal,
    processDonation: memberStore.processDonation,
    setDevMemberState: memberStore.setDevMemberState,
  };
};
