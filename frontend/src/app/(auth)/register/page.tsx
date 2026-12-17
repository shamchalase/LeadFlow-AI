'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  useRegisterInvitedMutation,
  useRegisterOrganizationMutation,
} from '@/features/auth/authApi';
import { useAppDispatch } from '@/hooks/useRedux';
import { setCredentials } from '@/store/authSlice';
import { addToast } from '@/store/uiSlice';

const orgSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  companyName: z.string().min(2, 'Company name is required'),
  industry: z.string().optional(),
});

const inviteSchema = z.object({
  token: z.string().min(8, 'Invitation token is required'),
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteTokenParam = searchParams.get('invite') || '';
  const dispatch = useAppDispatch();

  const [registerOrg, { isLoading: orgLoading }] =
    useRegisterOrganizationMutation();
  const [registerInvited, { isLoading: inviteLoading }] =
    useRegisterInvitedMutation();
  const [serverError, setServerError] = useState('');

  const orgForm = useForm<z.infer<typeof orgSchema>>({
    resolver: zodResolver(orgSchema),
  });

  const inviteForm = useForm<z.infer<typeof inviteSchema>>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { token: inviteTokenParam },
  });

  const onOrgSubmit = async (values: z.infer<typeof orgSchema>) => {
    setServerError('');
    try {
      const res = await registerOrg(values).unwrap();
      dispatch(
        setCredentials({
          user: res.data.user,
          organization: res.data.organization,
          accessToken: res.data.accessToken,
        })
      );
      dispatch(
        addToast({
          title: 'Organization created!',
          description: 'Welcome to your 14-day Pro trial.',
          variant: 'success',
        })
      );
      router.push('/dashboard');
    } catch (err: unknown) {
      setServerError(
        (err as { data?: { message?: string } })?.data?.message ||
          'Registration failed'
      );
    }
  };

  const onInviteSubmit = async (values: z.infer<typeof inviteSchema>) => {
    setServerError('');
    try {
      const res = await registerInvited(values).unwrap();
      dispatch(
        setCredentials({
          user: res.data.user,
          organization: res.data.organization,
          accessToken: res.data.accessToken,
        })
      );
      dispatch(addToast({ title: 'Joined organization!', variant: 'success' }));
      router.push('/dashboard');
    } catch (err: unknown) {
      setServerError(
        (err as { data?: { message?: string } })?.data?.message ||
          'Could not accept invitation'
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
            {inviteTokenParam ? 'Accept Team Invitation' : 'Create your organization'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {inviteTokenParam
              ? 'Set your name and password to join your team'
              : 'Launch your isolated CRM workspace in under a minute'}
          </p>
        </div>

        {serverError && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {serverError}
          </div>
        )}

        {inviteTokenParam ? (
          <form
            onSubmit={inviteForm.handleSubmit(onInviteSubmit)}
            className="mt-6 space-y-4"
          >
            <Input
              label="Invitation Token"
              error={inviteForm.formState.errors.token?.message}
              {...inviteForm.register('token')}
            />
            <Input
              label="Your Full Name"
              error={inviteForm.formState.errors.name?.message}
              {...inviteForm.register('name')}
            />
            <Input
              label="Password"
              type="password"
              error={inviteForm.formState.errors.password?.message}
              {...inviteForm.register('password')}
            />
            <Button type="submit" className="w-full" loading={inviteLoading}>
              Join Organization
            </Button>
          </form>
        ) : (
          <form
            onSubmit={orgForm.handleSubmit(onOrgSubmit)}
            className="mt-6 space-y-4"
          >
            <Input
              label="Your Full Name"
              placeholder="Sarah Jenkins"
              error={orgForm.formState.errors.name?.message}
              {...orgForm.register('name')}
            />
            <Input
              label="Work Email"
              type="email"
              placeholder="sarah@company.com"
              error={orgForm.formState.errors.email?.message}
              {...orgForm.register('email')}
            />
            <Input
              label="Company / Organization Name"
              placeholder="Acme Realty Group"
              error={orgForm.formState.errors.companyName?.message}
              {...orgForm.register('companyName')}
            />
            <Input
              label="Industry (Optional)"
              placeholder="Real Estate, Digital Marketing, Coaching..."
              {...orgForm.register('industry')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              error={orgForm.formState.errors.password?.message}
              {...orgForm.register('password')}
            />
            <Button type="submit" className="w-full" loading={orgLoading}>
              Create Organization & Start Trial
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
