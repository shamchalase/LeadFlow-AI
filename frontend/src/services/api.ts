import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from '@/lib/constants';
import { clearAuth, setAccessToken } from '@/store/authSlice';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as { auth: { accessToken: string | null } };
    const token =
      state.auth.accessToken ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('leadflow_access_token')
        : null);
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshResult = await rawBaseQuery(
      { url: '/auth/refresh', method: 'POST' },
      api,
      extraOptions
    );

    if (
      refreshResult.data &&
      typeof refreshResult.data === 'object' &&
      'data' in refreshResult.data
    ) {
      const payload = (refreshResult.data as { data: { accessToken: string } }).data;
      api.dispatch(setAccessToken(payload.accessToken));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(clearAuth());
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'Leads',
    'Pipeline',
    'Tasks',
    'Team',
    'Analytics',
    'Notifications',
    'Chat',
    'Billing',
    'Integrations',
    'Organization',
  ],
  endpoints: () => ({}),
});
