import { useSyncExternalStore } from 'react';

const UI_STORAGE_KEY = 'hrsjm_global_ui_v1';
const USER_PROFILE_KEY = 'hrsjm_user_profile';
const ADMIN_PROFILE_KEY = 'hrsjm_admin_profile';
const TOKEN_KEYS = ['hrsjm_auth_token', 'auth_token'] as const;

export type PortalType = 'admin' | 'member' | 'seeker' | 'user' | 'public';
export type ThemeMode = 'light' | 'dark';

export interface GlobalUserSummary {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  avatarUrl?: string;
  membershipId?: string;
}

export interface GlobalCacheEntry<T = unknown> {
  data: T;
  updatedAt: number;
  ttlMs: number;
}

export interface GlobalAppState {
  auth: {
    isAuthenticated: boolean;
    role: string | null;
    token: string | null;
    user: GlobalUserSummary | null;
  };
  ui: {
    sidebarCollapsed: boolean;
    theme: ThemeMode;
    activePortal: PortalType;
  };
  notifications: {
    unreadCount: number;
    lastSyncedAt: string | null;
  };
  cache: Record<string, GlobalCacheEntry>;
}

interface PersistedUiState {
  sidebarCollapsed: boolean;
  theme: ThemeMode;
}

const readTokenFromStorage = (): string | null => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  for (const key of TOKEN_KEYS) {
    const val = window.localStorage.getItem(key);
    if (val && val.trim().length > 0) return val;
  }
  return null;
};

const readUserFromStorage = (): GlobalUserSummary | null => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  for (const key of [USER_PROFILE_KEY, ADMIN_PROFILE_KEY]) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            id: parsed.id,
            name: parsed.fullName || parsed.full_name || parsed.name,
            email: parsed.email,
            phone: parsed.phone || parsed.mobile,
            role: parsed.role || parsed.userRole,
            avatarUrl: parsed.avatarUrl || parsed.avatar_url || parsed.photoUrl,
            membershipId: parsed.membershipId || parsed.membership_id,
          };
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return null;
};

const readUiFromStorage = (): PersistedUiState => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { sidebarCollapsed: false, theme: 'light' };
  }
  try {
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sidebarCollapsed: Boolean(parsed?.sidebarCollapsed),
        theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { sidebarCollapsed: false, theme: 'light' };
};

class GlobalStateStore {
  private state: GlobalAppState;
  private listeners: Set<() => void> = new Set();

  constructor() {
    const token = readTokenFromStorage();
    const user = token ? readUserFromStorage() : null;
    const ui = readUiFromStorage();

    this.state = {
      auth: {
        isAuthenticated: Boolean(token),
        role: user?.role ?? null,
        token,
        user,
      },
      ui: {
        sidebarCollapsed: ui.sidebarCollapsed,
        theme: ui.theme,
        activePortal: 'public',
      },
      notifications: {
        unreadCount: 0,
        lastSyncedAt: null,
      },
      cache: {},
    };
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  private persistUi(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const payload: PersistedUiState = {
        sidebarCollapsed: this.state.ui.sidebarCollapsed,
        theme: this.state.ui.theme,
      };
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public getSnapshot = (): GlobalAppState => this.state;

  public syncAuthFromStorage = (): void => {
    const token = readTokenFromStorage();
    const user = token ? readUserFromStorage() : null;
    const isAuthenticated = Boolean(token);
    const role = user?.role ?? null;

    if (
      this.state.auth.token === token &&
      this.state.auth.isAuthenticated === isAuthenticated &&
      this.state.auth.role === role &&
      JSON.stringify(this.state.auth.user) === JSON.stringify(user)
    ) {
      return;
    }

    this.state = {
      ...this.state,
      auth: {
        isAuthenticated,
        role,
        token,
        user,
      },
    };
    this.emit();
  };

  public setUser = (user: GlobalUserSummary | null, token?: string | null): void => {
    const resolvedToken = token !== undefined ? token : (this.state.auth.token ?? readTokenFromStorage());
    this.state = {
      ...this.state,
      auth: {
        isAuthenticated: Boolean(resolvedToken || user),
        role: user?.role ?? this.state.auth.role,
        token: resolvedToken,
        user,
      },
    };
    this.emit();
  };

  public clearSession = (): void => {
    this.state = {
      ...this.state,
      auth: {
        isAuthenticated: false,
        role: null,
        token: null,
        user: null,
      },
      notifications: {
        unreadCount: 0,
        lastSyncedAt: null,
      },
      cache: {},
    };
    this.emit();
  };

  public setSidebarCollapsed = (collapsed: boolean): void => {
    if (this.state.ui.sidebarCollapsed === collapsed) return;
    this.state = {
      ...this.state,
      ui: { ...this.state.ui, sidebarCollapsed: collapsed },
    };
    this.persistUi();
    this.emit();
  };

  public toggleSidebar = (): void => {
    this.setSidebarCollapsed(!this.state.ui.sidebarCollapsed);
  };

  public setTheme = (theme: ThemeMode): void => {
    if (this.state.ui.theme === theme) return;
    this.state = {
      ...this.state,
      ui: { ...this.state.ui, theme },
    };
    this.persistUi();
    this.emit();
  };

  public setActivePortal = (activePortal: PortalType): void => {
    if (this.state.ui.activePortal === activePortal) return;
    this.state = {
      ...this.state,
      ui: { ...this.state.ui, activePortal },
    };
    this.emit();
  };

  public setUnreadNotificationsCount = (unreadCount: number): void => {
    const safeCount = Math.max(0, unreadCount);
    this.state = {
      ...this.state,
      notifications: {
        unreadCount: safeCount,
        lastSyncedAt: new Date().toISOString(),
      },
    };
    this.emit();
  };

  public setCache = <T,>(key: string, data: T, ttlMs = 60_000): void => {
    this.state = {
      ...this.state,
      cache: {
        ...this.state.cache,
        [key]: { data, updatedAt: Date.now(), ttlMs },
      },
    };
    this.emit();
  };

  public getCache = <T,>(key: string): T | null => {
    const entry = this.state.cache[key];
    if (!entry) return null;
    if (Date.now() - entry.updatedAt > entry.ttlMs) {
      this.invalidateCache(key);
      return null;
    }
    return entry.data as T;
  };

  public invalidateCache = (key: string): void => {
    if (!(key in this.state.cache)) return;
    const nextCache = { ...this.state.cache };
    delete nextCache[key];
    this.state = { ...this.state, cache: nextCache };
    this.emit();
  };

  public clearCache = (): void => {
    if (Object.keys(this.state.cache).length === 0) return;
    this.state = { ...this.state, cache: {} };
    this.emit();
  };
}

export const globalStateStore = new GlobalStateStore();

export const useGlobalStore = (): GlobalAppState =>
  useSyncExternalStore(globalStateStore.subscribe, globalStateStore.getSnapshot);
