import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AuthUser, OrganizationSummary } from '@/types';

interface AuthState {
  user: AuthUser | null;
  organization: OrganizationSummary | null;
  accessToken: string | null;
  initialized: boolean;
}

const initialState: AuthState = {
  user: null,
  organization: null,
  accessToken: null,
  initialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthUser;
        organization?: OrganizationSummary | null;
        accessToken: string;
      }>
    ) => {
      state.user = action.payload.user;
      if (action.payload.organization !== undefined) {
        state.organization = action.payload.organization;
      }
      state.accessToken = action.payload.accessToken;
      state.initialized = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('leadflow_access_token', action.payload.accessToken);
      }
    },
    setAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('leadflow_access_token', action.payload);
      }
    },
    setProfile: (
      state,
      action: PayloadAction<{
        user: AuthUser;
        organization: OrganizationSummary | null;
      }>
    ) => {
      state.user = action.payload.user;
      state.organization = action.payload.organization;
      state.initialized = true;
    },
    markInitialized: (state) => {
      state.initialized = true;
    },
    clearAuth: (state) => {
      state.user = null;
      state.organization = null;
      state.accessToken = null;
      state.initialized = true;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('leadflow_access_token');
      }
    },
  },
});

export const {
  setCredentials,
  setAccessToken,
  setProfile,
  markInitialized,
  clearAuth,
} = authSlice.actions;

export default authSlice.reducer;
