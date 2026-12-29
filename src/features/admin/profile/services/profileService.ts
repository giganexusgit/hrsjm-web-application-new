/**
 * Profile & ID Card Service for HRSJM Admin Web Application.
 * Handles Profile DTO persistence, updates, password changes, and printable document rendering.
 */

import type { AdminDetailsInput, AdminProfile, ChangePasswordInput, PersonalInfoInput } from '../types/profile.types';
import { INITIAL_ADMIN_PROFILE } from '../data/profileFixtures';
import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { authService } from '@/features/auth/services/authService';
import { globalStateStore } from '@/store/globalStateStore';
import { printOfficialIdCardSheet } from '@/utils/officialIdCardPrint';

const PROFILE_STORAGE_KEY = 'hrsjm_admin_profile_data_v1';

export class ProfileService {
  private static instance: ProfileService;

  private constructor() { }

  public static getInstance(): ProfileService {
    if (!ProfileService.instance) {
      ProfileService.instance = new ProfileService();
    }
    return ProfileService.instance;
  }

  private formatDisplayDate(val?: string | null): string {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  public getProfile(): AdminProfile {
    const base = { ...INITIAL_ADMIN_PROFILE };
    try {
      const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
      let profile = stored ? { ...base, ...JSON.parse(stored) } : base;

      const userRaw = localStorage.getItem('hrsjm_user_profile');
      if (userRaw) {
        const u = JSON.parse(userRaw);
        if (u.id) {
          profile.adminId = u.admin_id || `ADM-${String(u.id).slice(0, 8).toUpperCase()}`;
        }
        if (u.full_name) {
          profile.fullName = u.full_name;
          profile.accountName = u.full_name;
        }
        if (u.email) profile.email = u.email;
        if (u.mobile_number) profile.phone = u.mobile_number;
        if (u.membership_number || u.member_id) {
          profile.memberId = u.membership_number || u.member_id;
        } else if (u.id && !profile.memberId) {
          profile.memberId = `HRSJM-${String(u.id).slice(0, 8).toUpperCase()}`;
        }
        if (u.created_at) {
          const since = this.formatDisplayDate(u.created_at);
          if (since) profile.memberSince = since;
        }
        if (u.membership_expires_at || u.valid_till || u.valid_upto) {
          const vt = this.formatDisplayDate(u.membership_expires_at || u.valid_till || u.valid_upto);
          if (vt) profile.validTill = vt;
        } else if (!profile.validTill) {
          profile.validTill = 'Lifetime / Active';
        }
        if (u.status) {
          profile.accountStatus =
            String(u.status).toUpperCase() === 'ACTIVE' ? 'Active' : String(u.status);
        }
        if (u.blood_group) profile.bloodGroup = u.blood_group;
        if (u.state) profile.state = u.state;
        if (u.city) profile.city = u.city;
        if (u.address) profile.address = u.address;
        if (u.avatar !== undefined) profile.avatar = u.avatar;
        if (u.dob) profile.dateOfBirth = u.dob;
      }
      return profile;
    } catch {
      // fallback to base
    }
    return base;
  }

  public async fetchLiveProfile(): Promise<AdminProfile> {
    try {
      const [meUser, memRes] = await Promise.all([
        authService.fetchMe().catch(() => null),
        apiClient.get<any>('/memberships/me').catch(() => null),
      ]);
      const mem = memRes?.data || memRes;
      const current = this.getProfile();
      const updated: AdminProfile = {
        ...current,
        ...(meUser?.id
          ? {
              adminId: `ADM-${String(meUser.id).slice(0, 8).toUpperCase()}`,
              fullName: meUser.full_name || current.fullName,
              accountName: meUser.full_name || current.accountName,
              email: meUser.email || current.email,
              phone: meUser.mobile_number || current.phone,
              avatar: meUser.avatar !== undefined ? meUser.avatar : current.avatar,
              dateOfBirth: (meUser as any).dob || current.dateOfBirth,
              memberSince:
                this.formatDisplayDate((meUser as any).created_at) || current.memberSince,
            }
          : {}),
      };
      if (mem && (mem.id || mem.membership_number)) {
        if (mem.membership_number) updated.memberId = mem.membership_number;
        const start = mem.start_date || mem.approved_at || mem.created_at;
        if (start) updated.memberSince = this.formatDisplayDate(start) || updated.memberSince;
        const end = mem.end_date || mem.expires_at || mem.valid_upto || mem.valid_till;
        updated.validTill = end ? this.formatDisplayDate(end) : 'Lifetime / Active';
        updated.hasAppliedMembership = true;
        if (mem.status) updated.membershipStatus = mem.status;
        if (mem.category?.name) updated.appliedMembershipType = mem.category.name;
      }
      this.saveProfile(updated);
      globalStateStore.syncAuthFromStorage();
      return updated;
    } catch {
      return this.getProfile();
    }
  }

  public saveProfile(profile: AdminProfile): void {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage error
    }
  }

  public async updatePersonalInfo(input: PersonalInfoInput): Promise<AdminProfile> {
    const cleanPhone = input.phone.replace(/\D/g, '').slice(-10) || input.phone.trim();
    await authService.updateMe({
      full_name: input.fullName.trim(),
      email: input.email.trim(),
      mobile_number: cleanPhone,
      dob: input.dateOfBirth || null,
    });
    const current = this.getProfile();
    const updated: AdminProfile = {
      ...current,
      fullName: input.fullName.trim(),
      accountName: input.fullName.trim(),
      email: input.email.trim(),
      phone: cleanPhone,
      dateOfBirth: input.dateOfBirth || current.dateOfBirth,
      bloodGroup: input.bloodGroup || current.bloodGroup,
      address: input.address !== undefined ? input.address : current.address,
      city: input.city !== undefined ? input.city : current.city,
      state: input.state !== undefined ? input.state : current.state,
      pincode: input.pincode !== undefined ? input.pincode : current.pincode,
    };
    this.saveProfile(updated);
    globalStateStore.syncAuthFromStorage();
    return updated;
  }

  public updateAdminDetails(input: AdminDetailsInput): AdminProfile {
    const current = this.getProfile();
    const updated: AdminProfile = {
      ...current,
      role: input.role || current.role,
      accountStatus: input.accountStatus || current.accountStatus,
      designation: input.designation !== undefined ? input.designation : current.designation,
      department: input.department !== undefined ? input.department : current.department,
    };
    this.saveProfile(updated);
    return updated;
  }

  public async updateAvatar(avatar: string | null): Promise<AdminProfile> {
    await authService.updateMe({
      avatar: (avatar ?? null) as unknown as string,
    });
    const current = this.getProfile();
    const updated: AdminProfile = {
      ...current,
      avatar,
    };
    this.saveProfile(updated);
    return updated;
  }

  public async changePassword(input: ChangePasswordInput): Promise<{ success: boolean; message: string }> {
    if (!input.currentPassword) {
      return { success: false, message: 'Please enter your current password.' };
    }
    if (input.newPassword.length < 8) {
      return { success: false, message: 'New password must be at least 8 characters in length.' };
    }
    if (input.newPassword !== input.confirmPassword) {
      return { success: false, message: 'New password and confirmation do not match.' };
    }
    if (input.currentPassword === input.newPassword) {
      return { success: false, message: 'New password cannot be identical to your current password.' };
    }

    try {
      const res = await apiClient.post<any>(ENDPOINTS.auth.changePassword, {
        current_password: input.currentPassword,
        new_password: input.newPassword,
        confirm_password: input.confirmPassword,
      });

      const message = (res && typeof res === 'object' && 'message' in res)
        ? (res as any).message
        : 'Administrator password updated successfully.';
      return { success: true, message };
    } catch (err: any) {
      const errorMsg =
        err?.message ||
        (err?.error && typeof err.error === 'string' ? err.error : null) ||
        'Failed to update administrator password. Please verify your current password.';
      return { success: false, message: errorMsg };
    }
  }

  /**
   * Generates a printable version of the official ID Card and triggers the browser print dialog.
   */
  public printIdCard(profile: AdminProfile): void {
    const jurisdiction =
      [profile.city, profile.state].filter(Boolean).join(', ') ||
      profile.department ||
      'National Secretariat';
    const fullAddress =
      [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ') ||
      '—';

    printOfficialIdCardSheet({
      name: profile.fullName || profile.accountName || 'HRSJM Official',
      designation: profile.designation || profile.role || profile.membershipType || 'Admin',
      jurisdiction,
      idCode: profile.memberId || profile.adminId || 'HRSJM-00001',
      dateOfBirth: profile.dateOfBirth || '—',
      validUpto: profile.validTill || 'Lifetime / Active',
      address: fullAddress,
      photoUrl: profile.avatar,
      status: profile.accountStatus || 'Active',
    });
  }
}

export const profileService = ProfileService.getInstance();
