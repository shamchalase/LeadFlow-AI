import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">
        About LeadFlow AI
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
        LeadFlow AI was architected to give small and medium-sized businesses an
        enterprise-grade CRM without forcing expensive per-seat AI add-ons or
        exposing private customer data to third-party LLM clouds.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Our Architecture Philosophy
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Built with Next.js, TypeScript, Express, PostgreSQL, Prisma, Socket.io, and
            local Ollama inference. Every organization gets strict tenant isolation, role
            permissions, and transparent audit logging.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Who Uses LeadFlow AI?
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Real estate brokerages, digital marketing agencies, coaching institutes,
            consultancies, and B2B sales teams managing multi-channel inbound leads.
          </p>
        </div>
      </div>

      <div className="mt-10">
        <Link href="/register">
          <Button>Create Your Workspace</Button>
        </Link>
      </div>
    </div>
  );
}
