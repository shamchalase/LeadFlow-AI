'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
} from '@/features/auth/authApi';

export default function ForgotPasswordPage() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [devPreviewToken, setDevPreviewToken] = useState('');
  const [error, setError] = useState('');

  const [forgotPassword, { isLoading: requesting }] = useForgotPasswordMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    try {
      const res = await forgotPassword({ email }).unwrap();
      setStatusMessage(res.message);
      if (res.data?.resetTokenPreview) {
        setDevPreviewToken(res.data.resetTokenPreview);
        setToken(res.data.resetTokenPreview);
      }
    } catch (err: unknown) {
      setError(
        (err as { data?: { message?: string } })?.data?.message ||
          'Failed to request reset'
      );
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    try {
      const res = await resetPassword({ token, password }).unwrap();
      setStatusMessage(res.message);
    } catch (err: unknown) {
      setError(
        (err as { data?: { message?: string } })?.data?.message ||
          'Failed to reset password'
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">
              LeadFlow AI
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
            Reset your password
          </h1>
        </div>

        {statusMessage && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {statusMessage}
            {devPreviewToken && (
              <p className="mt-1 break-all text-xs">
                Dev reset token: <code>{devPreviewToken}</code>
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {!token ? (
          <form onSubmit={handleRequestReset} className="mt-6 space-y-4">
            <Input
              label="Account Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
            <Button type="submit" className="w-full" loading={requesting}>
              Send Reset Instructions
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <Input
              label="Reset Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
            <Button type="submit" className="w-full" loading={resetting}>
              Update Password
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
