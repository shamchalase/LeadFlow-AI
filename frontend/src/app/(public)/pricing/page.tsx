'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const planData = [
  {
    code: 'free',
    name: 'Free',
    monthly: 0,
    yearly: 0,
    limits: '3 employees · 100 leads',
    features: ['Basic CRM & pipeline', 'Task & follow-up reminders', 'Internal team chat'],
  },
  {
    code: 'basic',
    name: 'Basic',
    monthly: 29,
    yearly: 290,
    limits: '15 employees · 2,500 leads',
    features: ['Everything in Free', 'SMTP Email integration & logs', 'Analytics & CSV reports'],
  },
  {
    code: 'pro',
    name: 'Pro',
    monthly: 79,
    yearly: 790,
    popular: true,
    limits: '50 employees · 25,000 leads',
    features: ['Everything in Basic', 'Local Ollama AI suite', 'WhatsApp adapter & PDF export'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    monthly: 199,
    yearly: 1990,
    limits: '500 employees · 500,000 leads',
    features: ['Everything in Pro', 'Custom Ollama model routing', 'Full organization audit logs'],
  },
];

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">
          Simple, Predictable Pricing
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          Every new organization starts with a 14-day Pro trial. Switch or test plans
          anytime using Demo Billing Mode.
        </p>
        <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              !yearly
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              yearly
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Yearly (2 months free)
          </button>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {planData.map((plan) => (
          <div
            key={plan.code}
            className={`flex flex-col rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900 ${
              plan.popular
                ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {plan.name}
            </h2>
            <p className="mt-1 text-xs font-medium text-indigo-600">{plan.limits}</p>
            <p className="mt-5 text-4xl font-extrabold text-slate-900 dark:text-white">
              ${yearly ? plan.yearly : plan.monthly}
              <span className="text-sm font-normal text-slate-500">
                /{yearly ? 'yr' : 'mo'}
              </span>
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-600 dark:text-slate-300">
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
                Start {plan.name}
              </Button>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
