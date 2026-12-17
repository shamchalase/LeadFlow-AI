'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  Kanban,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

const pipelinePreview = [
  { stage: 'New', count: 14, value: '$28,400', color: 'border-indigo-500' },
  { stage: 'Contacted', count: 9, value: '$19,200', color: 'border-blue-500' },
  { stage: 'Qualified', count: 6, value: '$34,500', color: 'border-amber-500' },
  { stage: 'Negotiation', count: 4, value: '$42,000', color: 'border-purple-500' },
  { stage: 'Converted', count: 11, value: '$78,900', color: 'border-emerald-500' },
];

const faqs = [
  {
    q: 'Does LeadFlow AI require paid OpenAI or external AI API keys?',
    a: 'No. LeadFlow AI integrates directly with Ollama running locally on your machine or private server (such as Qwen 2.5 or Llama 3), keeping customer records private and zero-cost.',
  },
  {
    q: 'How is data isolated between organizations?',
    a: 'Every user belongs to a single tenant organizationId derived from their authenticated JWT and database record. All leads, pipelines, tasks, chat threads, and analytics are strictly scoped to that organization.',
  },
  {
    q: 'Can we test emails and WhatsApp locally without paid accounts?',
    a: 'Yes! Local development uses Mailpit for SMTP email inspection and a built-in Mock WhatsApp Adapter alongside full Meta Cloud API architecture.',
  },
  {
    q: 'What roles are supported out of the box?',
    a: 'Super Admin, Organization Owner, Manager, and Employee—each enforced by backend RBAC middleware as well as role-aware frontend dashboards.',
  },
];

const plans = [
  {
    name: 'Free',
    price: '$0',
    desc: 'For solo founders getting organized',
    features: ['Up to 3 team members', 'Up to 100 leads', 'Kanban pipeline & tasks', 'Internal team chat'],
  },
  {
    name: 'Basic',
    price: '$29',
    desc: 'For small sales teams',
    features: ['Up to 15 team members', 'Up to 2,500 leads', 'SMTP Email & templates', 'Analytics & CSV export'],
  },
  {
    name: 'Pro',
    price: '$79',
    popular: true,
    desc: 'Full AI-powered CRM suite',
    features: ['Up to 50 team members', 'Up to 25,000 leads', 'Local Ollama AI Assistant', 'WhatsApp & PDF reports'],
  },
  {
    name: 'Enterprise',
    price: '$199',
    desc: 'For large multi-team agencies',
    features: ['Up to 500 team members', 'Up to 500,000 leads', 'Custom Ollama models', 'Full audit log governance'],
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white py-20 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-Tenant CRM + Local Ollama AI
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Close more deals with an{' '}
              <span className="text-indigo-600 dark:text-indigo-400">
                AI-powered CRM
              </span>{' '}
              built for growing teams
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              LeadFlow AI unites lead management, drag-and-drop sales pipelines,
              follow-up reminders, team chat, email & WhatsApp workflows, and
              privacy-first Ollama AI drafting inside one fast workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg">
                  Create Organization Free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/features">
                <Button variant="outline" size="lg">
                  Explore All Features
                </Button>
              </Link>
            </div>
          </div>

          {/* Pipeline Preview */}
          <div className="mt-16 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Live Workspace Preview (Illustrative Sample)
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Visual Sales Pipeline & Deal Forecasting
                </h2>
              </div>
              <Link href="/register" className="text-sm font-medium text-indigo-600 hover:underline">
                Launch your own board →
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {pipelinePreview.map((col) => (
                <div
                  key={col.stage}
                  className={`rounded-xl border-t-4 ${col.color} border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {col.stage}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                      {col.count}
                    </span>
                  </div>
                  <p className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                    {col.value}
                  </p>
                  <p className="text-xs text-slate-500">Pipeline value</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CRM & AI Feature Grid */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything your revenue team needs in one place
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Designed for real estate agencies, marketing firms, coaching institutes,
              consultants, and B2B sales teams.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Kanban,
                title: 'Drag-and-Drop Sales Pipeline',
                desc: 'Move deals across New, Contacted, Interested, Qualified, Negotiation, Converted, and Lost stages with automatic activity history.',
              },
              {
                icon: Bot,
                title: 'Local Ollama AI Assistant',
                desc: 'Generate personalized emails, lead summaries, qualification notes, and WhatsApp drafts without sending customer data to paid external APIs.',
              },
              {
                icon: Users,
                title: 'Multi-Tenant RBAC',
                desc: 'Complete organization isolation with Super Admin, Owner, Manager, and Employee permissions enforced at API and database levels.',
              },
              {
                icon: MessageSquare,
                title: 'Real-Time Team Chat',
                desc: 'Socket.io powered 1-to-1 and group conversations with typing indicators, online presence, and unread counters.',
              },
              {
                icon: Mail,
                title: 'Email & WhatsApp Adapters',
                desc: 'Send templated SMTP emails (Mailpit-ready for dev) and opt-in WhatsApp messages with Meta Cloud API & Mock adapter support.',
              },
              {
                icon: BarChart3,
                title: 'Live Analytics & Exports',
                desc: 'Track conversion rates, pipeline value vs. collected revenue, employee performance, and export CSV or PDF reports.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="bg-slate-50 py-20 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Transparent SaaS Plans
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Start with a 14-day Pro trial. Demo billing mode included for local testing.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900 ${
                  plan.popular
                    ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {plan.name}
                  </h3>
                  {plan.popular && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">{plan.desc}</p>
                <p className="mt-5 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {plan.price}
                  <span className="text-sm font-normal text-slate-500">/mo</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="mt-6 block">
                  <Button
                    variant={plan.popular ? 'primary' : 'outline'}
                    className="w-full"
                  >
                    Get Started
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Testimonials */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
              Demo Customer Testimonials (Sample Content)
            </span>
            <h2 className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
              Built for high-velocity sales organizations
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  'Moving our 18 real estate advisors onto LeadFlow AI cut missed follow-ups in half within two weeks.',
                author: 'Alex Rivera (Demo Persona)',
                role: 'Brokerage Director, Horizon Realty',
              },
              {
                quote:
                  'Having local Ollama AI draft outreach emails right next to each lead history keeps client data private and saves hours.',
                author: 'Nadia Patel (Demo Persona)',
                role: 'Founder, PixelScale Agency',
              },
              {
                quote:
                  'Role-based visibility lets managers monitor conversion rates while advisors focus on their assigned pipeline.',
                author: 'Daniel Brooks (Demo Persona)',
                role: 'Operations Lead, Apex Coaching',
              },
            ].map((item) => (
              <div
                key={item.author}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.author}
                  </p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-slate-50 py-20 dark:bg-slate-900/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-indigo-600" />
            <h2 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-10 space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={faq.q}
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="border-t border-slate-100 px-6 py-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
