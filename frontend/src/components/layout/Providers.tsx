'use client';

import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { store } from '@/store';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { dismissToast, setDarkMode } from '@/store/uiSlice';
import { markInitialized, setAccessToken, setProfile } from '@/store/authSlice';
import { API_BASE_URL } from '@/lib/constants';

function ToastContainer() {
  const toasts = useAppSelector((s) => s.ui.toasts);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      setTimeout(() => dispatch(dismissToast(t.id)), 4500)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          {toast.variant === 'error' && (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          )}
          {toast.variant === 'info' && (
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          )}
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {toast.title}
            </p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {toast.description}
              </p>
            )}
          </div>
          <button
            onClick={() => dispatch(dismissToast(toast.id))}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function BootstrapSession({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const savedTheme = localStorage.getItem('leadflow_theme');
    if (savedTheme === 'dark') {
      dispatch(setDarkMode(true));
    }

    const hydrate = async () => {
      const token = localStorage.getItem('leadflow_access_token');
      if (!token) {
        dispatch(markInitialized());
        return;
      }

      dispatch(setAccessToken(token));
      try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });

        if (res.ok) {
          const json = await res.json();
          dispatch(
            setProfile({
              user: json.data.user,
              organization: json.data.organization,
            })
          );
          return;
        }
      } catch {
        // Ignore network errors during hydration
      }
      dispatch(markInitialized());
    };

    hydrate();
  }, [dispatch]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <BootstrapSession>
        {children}
        <ToastContainer />
      </BootstrapSession>
    </Provider>
  );
}
