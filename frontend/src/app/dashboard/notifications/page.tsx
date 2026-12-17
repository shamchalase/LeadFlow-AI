'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge, EmptyState, Skeleton } from '@/components/ui/Feedback';
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '@/features/notifications/notificationsApi';
import { formatDateTime } from '@/lib/utils';

export default function NotificationsPage() {
  const { data, isLoading } = useGetNotificationsQuery(50);
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  const items = data?.data?.items || [];
  const unreadCount = data?.data?.unreadCount || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="text-sm text-slate-500">
            {unreadCount} unread notification(s).
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => markAllRead()}
          loading={markingAll}
          disabled={unreadCount === 0}
        >
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="All caught up"
          description="You will receive real-time alerts for lead assignments, reminders, chat messages, and payments."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {items.map((notif) => (
              <div
                key={notif.id}
                className={`flex flex-wrap items-center justify-between gap-4 px-6 py-4 ${
                  notif.isRead ? '' : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {notif.title}
                    </p>
                    {!notif.isRead && (
                      <Badge className="bg-indigo-600 text-white">New</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {notif.message}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDateTime(notif.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {notif.link && (
                    <Link href={notif.link}>
                      <Button size="sm" variant="outline">
                        Open
                      </Button>
                    </Link>
                  )}
                  {!notif.isRead && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markRead(notif.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
