import { configureStore } from '@reduxjs/toolkit';
import globalReducer from './globalSlice';

export const reduxStore = configureStore({
  reducer: {
    global: globalReducer,
  },
  devTools: import.meta.env.DEV,
});

export type RootState = ReturnType<typeof reduxStore.getState>;
export type AppDispatch = typeof reduxStore.dispatch;
