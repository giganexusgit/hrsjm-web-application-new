import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  globalStateStore,
  type GlobalAppState,
  type GlobalUserSummary,
  type PortalType,
  type ThemeMode,
} from '../globalStateStore';

const initialState: GlobalAppState = globalStateStore.getSnapshot();

const globalSlice = createSlice({
  name: 'global',
  initialState,
  reducers: {
    syncFromGlobalSnapshot: (_state, action: PayloadAction<GlobalAppState>) => {
      return action.payload;
    },
    setReduxUser: (
      state,
      action: PayloadAction<{ user: GlobalUserSummary | null; token?: string | null }>
    ) => {
      const { user, token } = action.payload;
      const resolvedToken = token !== undefined ? token : state.auth.token;
      state.auth = {
        isAuthenticated: Boolean(resolvedToken || user),
        role: user?.role ?? state.auth.role,
        token: resolvedToken,
        user,
      };
    },
    clearReduxSession: (state) => {
      state.auth = {
        isAuthenticated: false,
        role: null,
        token: null,
        user: null,
      };
      state.notifications = {
        unreadCount: 0,
        lastSyncedAt: null,
      };
      state.cache = {};
    },
    setReduxSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.ui.sidebarCollapsed = action.payload;
    },
    toggleReduxSidebar: (state) => {
      state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
    },
    setReduxTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.ui.theme = action.payload;
    },
    setReduxActivePortal: (state, action: PayloadAction<PortalType>) => {
      state.ui.activePortal = action.payload;
    },
    setReduxUnreadNotificationsCount: (state, action: PayloadAction<number>) => {
      state.notifications = {
        unreadCount: Math.max(0, action.payload),
        lastSyncedAt: new Date().toISOString(),
      };
    },
    setReduxCacheEntry: (
      state,
      action: PayloadAction<{ key: string; data: unknown; ttlMs?: number }>
    ) => {
      const { key, data, ttlMs = 60_000 } = action.payload;
      state.cache[key] = {
        data,
        updatedAt: Date.now(),
        ttlMs,
      };
    },
    invalidateReduxCacheEntry: (state, action: PayloadAction<string>) => {
      delete state.cache[action.payload];
    },
    clearReduxCache: (state) => {
      state.cache = {};
    },
  },
});

export const {
  syncFromGlobalSnapshot,
  setReduxUser,
  clearReduxSession,
  setReduxSidebarCollapsed,
  toggleReduxSidebar,
  setReduxTheme,
  setReduxActivePortal,
  setReduxUnreadNotificationsCount,
  setReduxCacheEntry,
  invalidateReduxCacheEntry,
  clearReduxCache,
} = globalSlice.actions;

export default globalSlice.reducer;
