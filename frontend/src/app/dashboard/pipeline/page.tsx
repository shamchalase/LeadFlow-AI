'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Calendar, GripVertical } from 'lucide-react';
import { Badge, Skeleton } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Input';
import { useGetTeamMembersQuery } from '@/features/employees/employeesApi';
import {
  PipelineColumn,
  useGetPipelineBoardQuery,
  useMovePipelineStageMutation,
} from '@/features/pipeline/pipelineApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { LEAD_SOURCES, LEAD_STATUSES, PRIORITY_COLORS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';
import { LeadRecord, LeadStatus } from '@/types';

function DraggableLeadCard({
  lead,
  onStageSelect,
}: {
  lead: LeadRecord;
  onStageSelect: (leadId: string, stage: LeadStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: lead.id,
      data: { status: lead.status },
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow dark:border-slate-800 dark:bg-slate-900 ${
        isDragging ? 'z-50 opacity-85 shadow-lg ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/dashboard/leads/${lead.id}`}
          className="text-sm font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
        >
          {lead.fullName}
        </Link>
        <button
          type="button"
          {...listeners}
          {...attributes}
          className="cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing"
          aria-label={`Drag ${lead.fullName}`}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      {lead.companyName && (
        <p className="mt-0.5 text-xs text-slate-500">{lead.companyName}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <Badge className={PRIORITY_COLORS[lead.priority]}>{lead.priority}</Badge>
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {formatCurrency(lead.budget)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
        <span>{lead.assignedTo?.name || 'Unassigned'}</span>
        {lead.nextFollowUpAt && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(lead.nextFollowUpAt)}
          </span>
        )}
      </div>

      <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-slate-800">
        <select
          aria-label={`Move ${lead.fullName} stage`}
          value={lead.status}
          onChange={(e) => onStageSelect(lead.id, e.target.value as LeadStatus)}
          className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              Move to: {s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function DroppableColumn({
  column,
  onStageSelect,
}: {
  column: PipelineColumn;
  onStageSelect: (leadId: string, stage: LeadStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.stage,
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[480px] w-72 shrink-0 flex-col rounded-2xl border p-3 transition-colors ${
        isOver
          ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
          : 'border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/50'
      }`}
    >
      <div
        className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800"
        style={{ borderTopColor: column.color }}
      >
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {column.stage}
          </h2>
          <p className="text-xs text-slate-500">
            {formatCurrency(column.totalValue)}
          </p>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
          {column.count}
        </span>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto">
        {column.leads.map((lead) => (
          <DraggableLeadCard
            key={lead.id}
            lead={lead}
            onStageSelect={onStageSelect}
          />
        ))}
      </div>
    </div>
  );
}

export default function PipelinePage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isManager =
    user?.role === 'organization_owner' ||
    user?.role === 'manager' ||
    user?.role === 'super_admin';

  const [assignedTo, setAssignedTo] = useState('');
  const [source, setSource] = useState('');

  const { data, isLoading } = useGetPipelineBoardQuery({
    ...(assignedTo ? { assignedTo } : {}),
    ...(source ? { source } : {}),
  });
  const { data: teamData } = useGetTeamMembersQuery({});
  const [moveStage] = useMovePipelineStageMutation();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const handleStageChange = async (leadId: string, stage: LeadStatus) => {
    try {
      await moveStage({ leadId, stage }).unwrap();
      dispatch(addToast({ title: `Moved lead to ${stage}`, variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Could not move lead', variant: 'error' }));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const targetStage = over.id as LeadStatus;
    const currentStage = active.data.current?.status as LeadStatus | undefined;
    if (targetStage && targetStage !== currentStage) {
      handleStageChange(String(active.id), targetStage);
    }
  };

  const columns = data?.data?.columns || [];
  const team = teamData?.data?.users || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Sales Pipeline
          </h1>
          <p className="text-sm text-slate-500">
            Drag and drop leads across stages or use the stage selector on each card.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {isManager && (
            <Select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-48"
            >
              <option value="">All Employees</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-44"
          >
            <option value="">All Sources</option>
            {LEAD_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex gap-4 overflow-x-auto">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-96 w-72 shrink-0" />
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {columns.map((col) => (
              <DroppableColumn
                key={col.stage}
                column={col}
                onStageSelect={handleStageChange}
              />
            ))}
          </div>
        </DndContext>
      )}
    </div>
  );
}
