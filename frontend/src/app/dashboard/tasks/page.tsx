'use client';

import React, { useState } from 'react';
import { Calendar, CheckCircle2, List, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge, EmptyState, Modal, Skeleton } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useGetTeamMembersQuery } from '@/features/employees/employeesApi';
import { useGetLeadsQuery } from '@/features/leads/leadsApi';
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGetTasksQuery,
  useUpdateTaskMutation,
} from '@/features/tasks/tasksApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { LEAD_PRIORITIES, PRIORITY_COLORS, TASK_TYPES } from '@/lib/constants';
import { formatDate, formatDateTime } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';
import { LeadPriority, TaskRecord, TaskType } from '@/types';

export default function TasksPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isManager =
    user?.role === 'organization_owner' ||
    user?.role === 'manager' ||
    user?.role === 'super_admin';

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TaskType>('Follow-up');
  const [priority, setPriority] = useState<LeadPriority>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [leadId, setLeadId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const { data, isLoading } = useGetTasksQuery({
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(typeFilter ? { type: typeFilter } : {}),
  });
  const { data: leadsData } = useGetLeadsQuery({ limit: 50 });
  const { data: teamData } = useGetTeamMembersQuery({});

  const [createTask, { isLoading: creating }] = useCreateTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();

  const tasks = data?.data || [];
  const leads = leadsData?.data?.leads || [];
  const team = teamData?.data?.users || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTask({
        title,
        description,
        type,
        priority,
        dueDate: new Date(dueDate).toISOString(),
        ...(leadId ? { leadId } : {}),
        ...(assignedTo ? { assignedTo } : {}),
      }).unwrap();
      dispatch(addToast({ title: 'Follow-up task scheduled', variant: 'success' }));
      setModalOpen(false);
      setTitle('');
      setDescription('');
    } catch {
      dispatch(addToast({ title: 'Failed to create task', variant: 'error' }));
    }
  };

  const toggleComplete = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    await updateTask({ id: task.id, body: { status: nextStatus } }).unwrap();
    dispatch(
      addToast({
        title: nextStatus === 'completed' ? 'Task completed' : 'Task reopened',
        variant: 'success',
      })
    );
  };

  // Group tasks by calendar day for calendar view
  const groupedByDate = tasks.reduce<Record<string, TaskRecord[]>>((acc, task) => {
    const key = formatDate(task.dueDate);
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Tasks & Follow-ups
          </h1>
          <p className="text-sm text-slate-500">
            Schedule calls, emails, meetings, and automatic reminder notifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'calendar'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Task
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </Select>

          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-44"
          >
            <option value="">All Types</option>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No tasks scheduled"
          description="Create a follow-up call, email, or meeting task to stay on top of leads."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule Follow-up
            </Button>
          }
        />
      ) : viewMode === 'list' ? (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleComplete(task)}
                    className={`mt-0.5 rounded-full p-1 ${
                      task.status === 'completed'
                        ? 'text-emerald-600'
                        : 'text-slate-300 hover:text-indigo-600'
                    }`}
                    title="Toggle completion"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        task.status === 'completed'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {task.type} · Due {formatDateTime(task.dueDate)}
                      {task.lead ? ` · Lead: ${task.lead.fullName}` : ''}
                      {task.assignedTo ? ` · Rep: ${task.assignedTo.name}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge className={PRIORITY_COLORS[task.priority]}>
                    {task.priority}
                  </Badge>
                  <Badge
                    className={
                      task.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : task.status === 'overdue'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }
                  >
                    {task.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(groupedByDate).map(([day, dayTasks]) => (
            <Card key={day}>
              <CardHeader>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {day} ({dayTasks.length})
                </h2>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{t.title}</span>
                      <Badge
                        className={
                          t.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : t.status === 'overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }
                      >
                        {t.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {t.type} · {formatDateTime(t.dueDate)}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Task / Follow-up"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Task Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Discovery call with prospect"
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Task Type"
              value={type}
              onChange={(e) => setType(e.target.value as TaskType)}
            >
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as LeadPriority)}
            >
              {LEAD_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Due Date & Time"
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
          <Select
            label="Related Lead (Optional)"
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
          >
            <option value="">None</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName} {l.companyName ? `(${l.companyName})` : ''}
              </option>
            ))}
          </Select>
          {isManager && (
            <Select
              label="Assign To"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              <option value="">Myself</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          )}
          <Textarea
            label="Notes"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Save Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
