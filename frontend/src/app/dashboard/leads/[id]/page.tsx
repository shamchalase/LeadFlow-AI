'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Bot, Mail, MessageCircle, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge, Skeleton } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Input';
import {
  useAiEmailDraftMutation,
  useAiFollowUpSuggestionMutation,
  useAiLeadSummaryMutation,
  useAiQualifyLeadMutation,
  useAiWhatsAppDraftMutation,
  useSendEmailMutation,
  useSendWhatsAppMutation,
} from '@/features/integrations/workspaceApi';
import {
  useAddLeadActivityMutation,
  useGetLeadByIdQuery,
  useUpdateLeadMutation,
} from '@/features/leads/leadsApi';
import { useAppDispatch } from '@/hooks/useRedux';
import { LEAD_STATUSES, PRIORITY_COLORS, STATUS_COLORS } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';
import { LeadStatus } from '@/types';

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const dispatch = useAppDispatch();

  const { data, isLoading } = useGetLeadByIdQuery(params.id);
  const [updateLead] = useUpdateLeadMutation();
  const [addActivity, { isLoading: addingNote }] = useAddLeadActivityMutation();

  const [aiSummary, { data: summaryData, isLoading: summarizing }] =
    useAiLeadSummaryMutation();
  const [aiFollowUp, { data: followUpData, isLoading: suggesting }] =
    useAiFollowUpSuggestionMutation();
  const [aiQualify, { data: qualifyData, isLoading: qualifying }] =
    useAiQualifyLeadMutation();
  const [aiEmailDraft, { isLoading: draftingEmail }] = useAiEmailDraftMutation();
  const [aiWhatsAppDraft, { isLoading: draftingWa }] = useAiWhatsAppDraftMutation();
  const [sendEmail, { isLoading: sendingEmail }] = useSendEmailMutation();
  const [sendWhatsApp, { isLoading: sendingWa }] = useSendWhatsAppMutation();

  const [noteTitle, setNoteTitle] = useState('');
  const [noteDesc, setNoteDesc] = useState('');
  const [noteType, setNoteType] = useState('note');

  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailAiNotice, setEmailAiNotice] = useState('');

  const [waMessage, setWaMessage] = useState('');
  const [waOptInConfirm, setWaOptInConfirm] = useState(false);

  if (isLoading || !data?.data?.lead) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const { lead, activities } = data.data;

  const handleStatusChange = async (status: LeadStatus) => {
    await updateLead({ id: lead.id, body: { status } }).unwrap();
    dispatch(addToast({ title: `Lead moved to ${status}`, variant: 'success' }));
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await addActivity({
      leadId: lead.id,
      type: noteType,
      title: noteTitle,
      description: noteDesc,
    }).unwrap();
    setNoteTitle('');
    setNoteDesc('');
    dispatch(addToast({ title: 'Activity recorded', variant: 'success' }));
  };

  const handleGenerateEmail = async () => {
    const res = await aiEmailDraft({
      leadId: lead.id,
      purpose: `Follow up on ${lead.status} stage`,
      tone: 'professional',
    }).unwrap();
    setEmailSubject(res.data.subject);
    setEmailBody(res.data.body);
    setEmailAiNotice(res.data.aiLabel);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead.email) {
      dispatch(addToast({ title: 'Lead has no email address', variant: 'error' }));
      return;
    }
    const res = await sendEmail({
      leadId: lead.id,
      toEmail: lead.email,
      subject: emailSubject,
      body: emailBody,
    }).unwrap();
    dispatch(addToast({ title: res.message, variant: 'success' }));
  };

  const handleGenerateWa = async () => {
    const res = await aiWhatsAppDraft({
      leadId: lead.id,
      goal: `Follow up on ${lead.status}`,
    }).unwrap();
    setWaMessage(res.data.message);
  };

  const handleSendWa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead.phone) {
      dispatch(addToast({ title: 'Lead has no phone number', variant: 'error' }));
      return;
    }
    try {
      await sendWhatsApp({
        leadId: lead.id,
        phoneNumber: lead.phone,
        messageBody: waMessage,
        confirmOptIn: waOptInConfirm,
      }).unwrap();
      setWaMessage('');
      dispatch(addToast({ title: 'WhatsApp message processed', variant: 'success' }));
    } catch (err: unknown) {
      dispatch(
        addToast({
          title: 'WhatsApp Blocked',
          description:
            (err as { data?: { message?: string } })?.data?.message ||
            'Opt-in consent required',
          variant: 'error',
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/leads"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {lead.fullName}
              </h1>
              <Badge className={STATUS_COLORS[lead.status]}>{lead.status}</Badge>
              <Badge className={PRIORITY_COLORS[lead.priority]}>{lead.priority}</Badge>
            </div>
            <p className="text-sm text-slate-500">
              {lead.companyName || 'Individual'} · {lead.email || 'No email'} ·{' '}
              {lead.phone || 'No phone'}
            </p>
          </div>
        </div>

        <div className="w-48">
          <Select
            value={lead.status}
            onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                Stage: {s}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Profile + AI Insights */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Lead Overview</h2>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Budget</span>
                <span className="font-semibold">{formatCurrency(lead.budget)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Source</span>
                <span>{lead.source}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Industry</span>
                <span>{lead.industry || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span>{lead.location || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Rep</span>
                <span>{lead.assignedTo?.name || 'Unassigned'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">WhatsApp Opt-In</span>
                <span>{lead.whatsappOptIn ? 'Yes' : 'No'}</span>
              </div>
              {lead.description && (
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                  {lead.description}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Local Ollama AI Insights */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-semibold">Ollama AI Copilot</h2>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => aiSummary({ leadId: lead.id })}
                  loading={summarizing}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Summarize
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => aiFollowUp({ leadId: lead.id })}
                  loading={suggesting}
                >
                  Next Step
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => aiQualify({ leadId: lead.id })}
                  loading={qualifying}
                >
                  Qualify
                </Button>
              </div>

              {summaryData?.data && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 text-xs dark:border-indigo-900 dark:bg-indigo-950/40">
                  <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {summaryData.data.aiLabel}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-200">
                    {summaryData.data.summary}
                  </p>
                </div>
              )}

              {followUpData?.data && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/40">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {followUpData.data.aiLabel}
                  </p>
                  <p className="mt-1 font-medium">
                    {followUpData.data.channel} ({followUpData.data.timing}):{' '}
                    {followUpData.data.recommendedAction}
                  </p>
                </div>
              )}

              {qualifyData?.data && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/40">
                  <p className="font-semibold text-amber-800 dark:text-amber-300">
                    Interest: {qualifyData.data.potentialInterest} · Priority:{' '}
                    {qualifyData.data.recommendedPriority}
                  </p>
                  <p className="mt-1">{qualifyData.data.qualificationNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Middle & Right: Outreach + Activity Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Email Composer */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-semibold">Email Outreach</h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleGenerateEmail}
                  loading={draftingEmail}
                >
                  AI Draft
                </Button>
              </CardHeader>
              <CardContent>
                {emailAiNotice && (
                  <p className="mb-2 text-[11px] font-medium text-indigo-600">
                    {emailAiNotice}
                  </p>
                )}
                <form onSubmit={handleSendEmail} className="space-y-3">
                  <Input
                    label="Subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Following up..."
                    required
                  />
                  <Textarea
                    label="Message (Review before sending)"
                    rows={4}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    required
                  />
                  <Button type="submit" size="sm" loading={sendingEmail}>
                    Send Email via SMTP
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* WhatsApp Composer */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-base font-semibold">WhatsApp Outreach</h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleGenerateWa}
                  loading={draftingWa}
                >
                  AI Draft
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSendWa} className="space-y-3">
                  <Textarea
                    label="WhatsApp Draft (Opt-in Required)"
                    rows={4}
                    value={waMessage}
                    onChange={(e) => setWaMessage(e.target.value)}
                    placeholder="Draft a short opt-in compliant message..."
                    required
                  />
                  {!lead.whatsappOptIn && (
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={waOptInConfirm}
                        onChange={(e) => setWaOptInConfirm(e.target.checked)}
                      />
                      Confirm customer provided WhatsApp opt-in consent
                    </label>
                  )}
                  <Button type="submit" size="sm" loading={sendingWa}>
                    Send WhatsApp Message
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Activity Log + Add Note */}
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Activity History & Notes</h2>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleAddActivity} className="grid gap-3 sm:grid-cols-4">
                <Select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value)}
                >
                  <option value="note">Note</option>
                  <option value="call">Phone Call</option>
                  <option value="email">Email Log</option>
                </Select>
                <Input
                  placeholder="Activity title..."
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="sm:col-span-2"
                  required
                />
                <Button type="submit" loading={addingNote}>
                  <Plus className="h-4 w-4" /> Log Activity
                </Button>
                <div className="sm:col-span-4">
                  <Input
                    placeholder="Optional details..."
                    value={noteDesc}
                    onChange={(e) => setNoteDesc(e.target.value)}
                  />
                </div>
              </form>

              <div className="space-y-3">
                {activities.length === 0 ? (
                  <p className="text-sm text-slate-500">No activities yet.</p>
                ) : (
                  activities.map((act) => (
                    <div
                      key={String(act.id)}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {String(act.title)}
                        </p>
                        <span className="text-xs text-slate-400">
                          {formatDateTime(String(act.createdAt))}
                        </span>
                      </div>
                      {Boolean(act.description) && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {String(act.description)}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
