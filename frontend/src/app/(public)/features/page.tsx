import Link from 'next/link';
import {
  Bot,
  CalendarClock,
  Kanban,
  Lock,
  Mail,
  MessageSquare,
  PieChart,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

const featureGroups = [
  {
    icon: Users,
    title: 'Lead Capture & Duplicate Detection',
    points: [
      'Server-side pagination, search, sorting, and multi-field filters',
      'CSV bulk import with automatic email/phone duplicate checks',
      'Bulk employee assignment and CSV export controls',
    ],
  },
  {
    icon: Kanban,
    title: 'Drag-and-Drop Sales Pipeline',
    points: [
      '7 configurable sales stages from New to Converted & Lost',
      'Instant PostgreSQL stage persistence & deal value totals',
      'Full stage transition audit trail on every lead',
    ],
  },
  {
    icon: CalendarClock,
    title: 'Tasks, Follow-ups & Reminders',
    points: [
      'Phone Call, Email, Meeting, WhatsApp, and Follow-up tasks',
      'Automatic overdue tracking and duplicate-free reminder jobs',
      'Calendar-sorted daily follow-up queues',
    ],
  },
  {
    icon: Bot,
    title: 'Privacy-First Local Ollama AI',
    points: [
      'Email draft generator, lead summary, and qualification scoring',
      'WhatsApp draft assistant & authorized CRM Q&A assistant',
      'Graceful fallback when local Ollama model is offline',
    ],
  },
  {
    icon: Mail,
    title: 'Email & WhatsApp Adapters',
    points: [
      'Nodemailer SMTP with Mailpit support for local testing',
      'Email templates, sending logs, and failed-email retry',
      'WhatsApp opt-in consent & mock/Meta Cloud API modes',
    ],
  },
  {
    icon: MessageSquare,
    title: 'Internal Team Chat & Notifications',
    points: [
      'Socket.io 1-to-1 and group chats isolated per organization',
      'Typing indicators, online/offline presence, and read receipts',
      'Real-time notifications for assignments and reminders',
    ],
  },
  {
    icon: PieChart,
    title: 'Analytics & Executive Reports',
    points: [
      'Conversion rates, source attribution, and employee scorecards',
      'Clear separation of active pipeline value vs. collected revenue',
      'One-click CSV and PDF report exports',
    ],
  },
  {
    icon: Lock,
    title: 'Enterprise Multi-Tenant Security',
    points: [
      'JWT access tokens + HTTP-only rotating refresh cookies',
      'Backend RBAC for Super Admin, Owner, Manager, and Employee',
      'Audit logs, rate limiting, Helmet, and Zod validation',
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">
          Complete CRM Capabilities
        </h1>
        <p className="mt-4 text-slate-600 dark:text-slate-400">
          Every module in LeadFlow AI is connected to real PostgreSQL models, RBAC
          middleware, and real-time events.
        </p>
      </div>

      <div className="mt-14 grid gap-8 md:grid-cols-2">
        {featureGroups.map((group) => (
          <div
            key={group.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <group.icon className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {group.title}
              </h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {group.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-14 text-center">
        <Link href="/register">
          <Button size="lg">Create Your Free Organization</Button>
        </Link>
      </div>
    </div>
  );
}
