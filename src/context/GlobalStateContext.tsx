import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  globalStateStore,
  useGlobalStore,
  type GlobalAppState,
  type GlobalUserSummary,
  type PortalType,
  type ThemeMode,
} from '../store/globalStateStore';
import { userAuthStore } from '../features/user/store/userAuthStore';
import { reduxStore } from '../store/redux/store';
import { syncFromGlobalSnapshot } from '../store/redux/globalSlice';

export interface GlobalStateContextValue {
  state: GlobalAppState;
  syncAuthFromStorage: () => void;
  setUser: (user: GlobalUserSummary | null, token?: string | null) => void;
  clearSession: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setTheme: (theme: ThemeMode) => void;
  setActivePortal: (portal: PortalType) => void;
  setUnreadNotificationsCount: (count: number) => void;
  setCache: <T>(key: string, data: T, ttlMs?: number) => void;
  getCache: <T>(key: string) => T | null;
  invalidateCache: (key: string) => void;
  clearCache: () => void;
}

const GlobalStateContext = createContext<GlobalStateContextValue | null>(null);

export const GlobalStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const state = useGlobalStore();

  useEffect(() => {
    // Mirror globalStateStore updates into Redux store
    const unsubscribeGlobal = globalStateStore.subscribe(() => {
      reduxStore.dispatch(syncFromGlobalSnapshot(globalStateStore.getSnapshot()));
    });

    // Keep global state synchronized with userAuthStore updates
    const unsubscribeUserAuth = userAuthStore.subscribe(() => {
      const authSnapshot = userAuthStore.getSnapshot();
      if (authSnapshot.status === 'authenticated' && authSnapshot.user) {
        const u = authSnapshot.user;
        globalStateStore.setUser({
          id: u.id,
          name: u.full_name,
          email: u.email ?? undefined,
          phone: u.mobile_number,
          role: u.roles?.[0]?.name || u.account_type,
          avatarUrl: u.avatar ?? undefined,
          membershipId: u.membership_number ?? undefined,
        });
        globalStateStore.setUnreadNotificationsCount(authSnapshot.unreadNotificationsCount);
      } else {
        globalStateStore.syncAuthFromStorage();
      }
    });

    // Cross-tab localStorage synchronization
    const handleStorageChange = (event: StorageEvent) => {
      if (
        !event.key ||
        event.key === 'hrsjm_auth_token' ||
        event.key === 'auth_token' ||
        event.key === 'hrsjm_user_profile' ||
        event.key === 'hrsjm_admin_profile'
      ) {
        globalStateStore.syncAuthFromStorage();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      unsubscribeGlobal();
      unsubscribeUserAuth();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const value = useMemo<GlobalStateContextValue>(
    () => ({
      state,
      syncAuthFromStorage: globalStateStore.syncAuthFromStorage,
      setUser: globalStateStore.setUser,
      clearSession: globalStateStore.clearSession,
      setSidebarCollapsed: globalStateStore.setSidebarCollapsed,
      toggleSidebar: globalStateStore.toggleSidebar,
      setTheme: globalStateStore.setTheme,
      setActivePortal: globalStateStore.setActivePortal,
      setUnreadNotificationsCount: globalStateStore.setUnreadNotificationsCount,
      setCache: globalStateStore.setCache,
      getCache: globalStateStore.getCache,
      invalidateCache: globalStateStore.invalidateCache,
      clearCache: globalStateStore.clearCache,
    }),
    [state]
  );

  return <GlobalStateContext.Provider value={value}>{children}</GlobalStateContext.Provider>;
};

export const useGlobalState = (): GlobalStateContextValue => {
  const ctx = useContext(GlobalStateContext);
  if (!ctx) {
    throw new Error('useGlobalState must be used within a GlobalStateProvider');
  }
  return ctx;
};
