'use client';

import React, { useState } from 'react';
import { Bot, Mail, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Input';
import {
  useAiEmailDraftMutation,
  useAiQualifyLeadMutation,
  useAiSalesAssistantMutation,
  useGetAiStatusQuery,
  useUpdateAiSettingsMutation,
} from '@/features/integrations/workspaceApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { LEAD_SOURCES } from '@/lib/constants';
import { addToast } from '@/store/uiSlice';

export default function AiAssistantPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isOwner =
    user?.role === 'organization_owner' || user?.role === 'super_admin';

  const { data: statusData } = useGetAiStatusQuery();
  const [updateSettings, { isLoading: savingSettings }] =
    useUpdateAiSettingsMutation();
  const [askAssistant, { data: assistantRes, isLoading: asking }] =
    useAiSalesAssistantMutation();
  const [generateEmail, { data: emailRes, isLoading: drafting }] =
    useAiEmailDraftMutation();
  const [qualifyLead, { data: qualifyRes, isLoading: qualifying }] =
    useAiQualifyLeadMutation();

  const status = statusData?.data;
  const [modelName, setModelName] = useState('');
  const [question, setQuestion] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [tone, setTone] = useState<'professional' | 'friendly' | 'persuasive' | 'concise'>('professional');

  const [qualName, setQualName] = useState('');
  const [qualBudget, setQualBudget] = useState(5000);
  const [qualSource, setQualSource] = useState('Website');
  const [qualNotes, setQualNotes] = useState('');

  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      model: modelName || status?.configuredModel || 'qwen2.5:7b',
      enabled: true,
    }).unwrap();
    dispatch(addToast({ title: 'Ollama model configuration saved', variant: 'success' }));
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    await askAssistant({ question }).unwrap();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Local Ollama AI Assistant
          </h1>
          <p className="text-sm text-slate-500">
            Privacy-first AI drafting, lead qualification, and authorized CRM Q&A.
          </p>
        </div>

        <Badge
          className={
            status?.ollamaAvailable
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-amber-100 text-amber-800'
          }
        >
          {status?.ollamaAvailable
            ? `Ollama Connected (${status.configuredModel})`
            : 'Ollama Offline — Using Safe Fallback Templates'}
        </Badge>
      </div>

      {/* Ollama Settings */}
      {isOwner && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Ollama Model Settings</h2>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSaveModel}
              className="flex flex-wrap items-end gap-3"
            >
              <div className="w-72">
                <Input
                  label="Active Local Model"
                  value={modelName || status?.configuredModel || 'qwen2.5:7b'}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="qwen2.5:7b"
                />
              </div>
              <Button type="submit" loading={savingSettings}>
                Save Model
              </Button>
              {status?.installedModels && status.installedModels.length > 0 && (
                <p className="text-xs text-slate-500">
                  Detected local models: {status.installedModels.join(', ')}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* AI Sales Assistant */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-2">
            <Bot className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold">
              AI Sales Assistant (Scoped to Your Authorized Leads)
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAsk} className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask e.g. 'Which high-priority leads need follow-up this week?'"
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                required
              />
              <Button type="submit" loading={asking}>
                <Send className="h-4 w-4" /> Ask AI
              </Button>
            </form>

            {assistantRes?.data && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  {assistantRes.data.aiLabel} · Analyzed{' '}
                  {assistantRes.data.referencedLeadCount} authorized lead(s)
                </p>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-800 dark:text-slate-200">
                  {assistantRes.data.answer}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Email Draft Generator */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Mail className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold">AI Email Generator</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                generateEmail({ customerName, purpose, tone });
              }}
              className="space-y-3"
            >
              <Input
                label="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Elena Rostova"
                required
              />
              <Input
                label="Email Purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Schedule 15-minute CRM onboarding demo"
                required
              />
              <Select
                label="Tone"
                value={tone}
                onChange={(e) =>
                  setTone(
                    e.target.value as
                      | 'professional'
                      | 'friendly'
                      | 'persuasive'
                      | 'concise'
                  )
                }
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="persuasive">Persuasive</option>
                <option value="concise">Concise</option>
              </Select>
              <Button type="submit" loading={drafting}>
                <Sparkles className="h-4 w-4" /> Generate Draft
              </Button>
            </form>

            {emailRes?.data && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
                <p className="text-xs font-semibold text-indigo-600">
                  {emailRes.data.aiLabel}
                </p>
                <p className="mt-2 font-semibold">Subject: {emailRes.data.subject}</p>
                <p className="mt-2 whitespace-pre-line text-slate-600 dark:text-slate-300">
                  {emailRes.data.body}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Lead Qualification */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-semibold">AI Lead Qualification</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                qualifyLead({
                  fullName: qualName,
                  budget: qualBudget,
                  source: qualSource,
                  description: qualNotes,
                });
              }}
              className="space-y-3"
            >
              <Input
                label="Prospect Name"
                value={qualName}
                onChange={(e) => setQualName(e.target.value)}
                placeholder="Horizon Estates"
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Budget ($)"
                  type="number"
                  value={qualBudget}
                  onChange={(e) => setQualBudget(Number(e.target.value))}
                />
                <Select
                  label="Source"
                  value={qualSource}
                  onChange={(e) => setQualSource(e.target.value)}
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
              <Textarea
                label="Lead Context"
                rows={2}
                value={qualNotes}
                onChange={(e) => setQualNotes(e.target.value)}
                placeholder="Needs multi-agent pipeline and automated reminders..."
              />
              <Button type="submit" loading={qualifying}>
                Analyze Qualification
              </Button>
            </form>

            {qualifyRes?.data && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-700">
                  {qualifyRes.data.aiLabel}
                </p>
                <p className="mt-2 font-semibold">
                  Interest: {qualifyRes.data.potentialInterest} · Suggested Priority:{' '}
                  {qualifyRes.data.recommendedPriority}
                </p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  {qualifyRes.data.qualificationNotes}
                </p>
                <p className="mt-1 text-xs font-medium text-indigo-600">
                  Next step: {qualifyRes.data.suggestedNextStep}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
