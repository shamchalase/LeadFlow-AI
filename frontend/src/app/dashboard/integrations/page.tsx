'use client';

import React, { useState } from 'react';
import { Bot, Mail, MessageCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/Input';
import {
  useConfigureSmtpMutation,
  useConfigureWhatsAppMutation,
  useGetEmailLogsQuery,
  useGetIntegrationsOverviewQuery,
  useGetWhatsAppLogsQuery,
  useRetryEmailMutation,
} from '@/features/integrations/workspaceApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { formatDateTime } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';

export default function IntegrationsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isOwner =
    user?.role === 'organization_owner' || user?.role === 'super_admin';

  const { data: overviewData } = useGetIntegrationsOverviewQuery();
  const { data: emailLogsData } = useGetEmailLogsQuery({});
  const { data: waLogsData } = useGetWhatsAppLogsQuery({});
  const [configureSmtp, { isLoading: savingSmtp }] = useConfigureSmtpMutation();
  const [configureWhatsApp, { isLoading: savingWa }] =
    useConfigureWhatsAppMutation();
  const [retryEmail] = useRetryEmailMutation();

  const overview = overviewData?.data;
  const emailLogs = emailLogsData?.data || [];
  const waLogs = waLogsData?.data || [];

  const [smtpHost, setSmtpHost] = useState('localhost');
  const [smtpPort, setSmtpPort] = useState(1025);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFromName, setSmtpFromName] = useState('LeadFlow AI');
  const [smtpFromEmail, setSmtpFromEmail] = useState('noreply@leadflow.local');

  const [waMode, setWaMode] = useState<'mock' | 'live'>('mock');
  const [waPhoneId, setWaPhoneId] = useState('');
  const [waToken, setWaToken] = useState('');

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await configureSmtp({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      user: smtpUser,
      pass: smtpPass,
      fromName: smtpFromName,
      fromEmail: smtpFromEmail,
      isEnabled: true,
    }).unwrap();
    dispatch(addToast({ title: 'SMTP settings saved', variant: 'success' }));
  };

  const handleSaveWa = async (e: React.FormEvent) => {
    e.preventDefault();
    await configureWhatsApp({
      mode: waMode,
      phoneNumberId: waPhoneId,
      accessToken: waToken,
      isEnabled: true,
    }).unwrap();
    dispatch(addToast({ title: 'WhatsApp settings saved', variant: 'success' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Integrations & Delivery Logs
        </h1>
        <p className="text-sm text-slate-500">
          Configure local Ollama AI, SMTP/Mailpit email, and WhatsApp Mock or Meta
          Cloud API adapters.
        </p>
      </div>

      {/* Status Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-indigo-600" />
                <h2 className="font-semibold">Local Ollama AI</h2>
              </div>
              <Badge
                className={
                  overview?.ollama?.available
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }
              >
                {overview?.ollama?.available ? 'Connected' : 'Fallback Ready'}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Model: {String(overview?.ollama?.model || 'qwen2.5:7b')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-indigo-600" />
                <h2 className="font-semibold">SMTP / Mailpit</h2>
              </div>
              <Badge className="bg-indigo-100 text-indigo-700">
                {String(overview?.smtp?.mode || 'mailpit_local')}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {String(overview?.smtp?.host || 'localhost')}:
              {String(overview?.smtp?.port || 1025)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-emerald-600" />
                <h2 className="font-semibold">WhatsApp Adapter</h2>
              </div>
              <Badge className="bg-emerald-100 text-emerald-700">
                {String(overview?.whatsapp?.mode || 'mock')}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Status: {String(overview?.whatsapp?.lastStatus || 'mock')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Config Forms (Owner Only) */}
      {isOwner && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">SMTP Configuration</h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSmtp} className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="SMTP Host"
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  required
                />
                <Input
                  label="Port"
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(Number(e.target.value))}
                  required
                />
                <Input
                  label="Username (Optional for Mailpit)"
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                />
                <Input
                  label="Password (Encrypted at rest)"
                  type="password"
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                />
                <Input
                  label="From Name"
                  value={smtpFromName}
                  onChange={(e) => setSmtpFromName(e.target.value)}
                  required
                />
                <Input
                  label="From Email"
                  type="email"
                  value={smtpFromEmail}
                  onChange={(e) => setSmtpFromEmail(e.target.value)}
                  required
                />
                <div className="sm:col-span-2">
                  <Button type="submit" loading={savingSmtp}>
                    Save SMTP Config
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">
                WhatsApp Cloud API / Mock Configuration
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveWa} className="space-y-3">
                <Select
                  label="Adapter Mode"
                  value={waMode}
                  onChange={(e) => setWaMode(e.target.value as 'mock' | 'live')}
                >
                  <option value="mock">Mock Adapter (Local Development)</option>
                  <option value="live">Meta Cloud API (Live Credentials)</option>
                </Select>
                <Input
                  label="Meta Phone Number ID"
                  value={waPhoneId}
                  onChange={(e) => setWaPhoneId(e.target.value)}
                  placeholder="Optional in mock mode"
                />
                <Input
                  label="Permanent Access Token (Encrypted at rest)"
                  type="password"
                  value={waToken}
                  onChange={(e) => setWaToken(e.target.value)}
                  placeholder="Optional in mock mode"
                />
                <Button type="submit" loading={savingWa}>
                  Save WhatsApp Config
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Email & WhatsApp History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Recent Email Logs</h2>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {emailLogs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No emails sent yet.</p>
            ) : (
              emailLogs.slice(0, 10).map((log) => (
                <div
                  key={String(log.id)}
                  className="flex items-center justify-between gap-3 px-6 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {String(log.subject)}
                    </p>
                    <p className="text-xs text-slate-500">
                      To: {String(log.toEmail)} · {formatDateTime(String(log.createdAt))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        log.status === 'sent'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }
                    >
                      {String(log.status)}
                    </Badge>
                    {log.status === 'failed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => retryEmail(String(log.id))}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Recent WhatsApp Logs</h2>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {waLogs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No WhatsApp messages yet.</p>
            ) : (
              waLogs.slice(0, 10).map((log) => (
                <div
                  key={String(log.id)}
                  className="flex items-center justify-between gap-3 px-6 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {String(log.messageBody)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {String(log.direction)} · {String(log.phoneNumber)} ·{' '}
                      {String(log.providerMode)}
                    </p>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-700">
                    {String(log.status)}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
