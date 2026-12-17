import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info';
}

interface UiState {
  darkMode: boolean;
  sidebarOpen: boolean;
  globalSearch: string;
  toasts: ToastItem[];
}

const initialState: UiState = {
  darkMode: false,
  sidebarOpen: true,
  globalSearch: '',
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleDarkMode: (state) => {
      state.darkMode = !state.darkMode;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', state.darkMode);
        localStorage.setItem('leadflow_theme', state.darkMode ? 'dark' : 'light');
      }
    },
    setDarkMode: (state, action: PayloadAction<boolean>) => {
      state.darkMode = action.payload;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', state.darkMode);
      }
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setGlobalSearch: (state, action: PayloadAction<string>) => {
      state.globalSearch = action.payload;
    },
    addToast: (state, action: PayloadAction<Omit<ToastItem, 'id'>>) => {
      state.toasts.push({
        ...action.payload,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      });
    },
    dismissToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  toggleDarkMode,
  setDarkMode,
  setSidebarOpen,
  setGlobalSearch,
  addToast,
  dismissToast,
} = uiSlice.actions;

export default uiSlice.reducer;
