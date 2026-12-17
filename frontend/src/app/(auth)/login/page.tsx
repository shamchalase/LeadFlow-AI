'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useLoginMutation } from '@/features/auth/authApi';
import { useAppDispatch } from '@/hooks/useRedux';
import { setCredentials } from '@/store/authSlice';
import { addToast } from '@/store/uiSlice';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError('');
    try {
      const res = await login(values).unwrap();
      dispatch(
        setCredentials({
          user: res.data.user,
          organization: res.data.organization,
          accessToken: res.data.accessToken,
        })
      );
      dispatch(addToast({ title: 'Welcome back!', variant: 'success' }));
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Invalid email or password';
      setServerError(msg);
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'Demo@12345');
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
            Sign in to your workspace
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your organization&apos;s CRM pipeline and AI tools
          </p>
        </div>

        {serverError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            label="Work Email"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" loading={isLoading}>
            Sign In
          </Button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Seeded Demo Quick-Fill (after running backend seed):
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { label: 'Owner', email: 'owner@acme-demo.local' },
              { label: 'Manager', email: 'manager@acme-demo.local' },
              { label: 'Employee', email: 'employee@acme-demo.local' },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => fillDemo(demo.email)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          New to LeadFlow AI?{' '}
          <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
            Create organization
          </Link>
        </p>
      </div>
    </div>
  );
}
