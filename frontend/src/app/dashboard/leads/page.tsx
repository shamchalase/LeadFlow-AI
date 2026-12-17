'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Modal,
  Skeleton,
} from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useGetTeamMembersQuery } from '@/features/employees/employeesApi';
import {
  useBulkAssignLeadsMutation,
  useCreateLeadMutation,
  useDeleteLeadMutation,
  useGetLeadsQuery,
  useImportLeadsCsvMutation,
  useUpdateLeadMutation,
} from '@/features/leads/leadsApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import {
  API_BASE_URL,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  PRIORITY_COLORS,
  STATUS_COLORS,
} from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { setGlobalSearch, addToast } from '@/store/uiSlice';
import { LeadPriority, LeadRecord, LeadSource, LeadStatus } from '@/types';

const emptyLeadForm = {
  fullName: '',
  email: '',
  phone: '',
  companyName: '',
  source: 'Website' as LeadSource,
  industry: '',
  budget: 0,
  location: '',
  description: '',
  status: 'New' as LeadStatus,
  priority: 'Medium' as LeadPriority,
  assignedTo: '',
  whatsappOptIn: false,
};

export default function LeadsPage() {
  const dispatch = useAppDispatch();
  const globalSearch = useAppSelector((s) => s.ui.globalSearch);
  const { user, accessToken } = useAppSelector((s) => s.auth);
  const isManager =
    user?.role === 'organization_owner' ||
    user?.role === 'manager' ||
    user?.role === 'super_admin';

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [formState, setFormState] = useState(emptyLeadForm);
  const [deleteTarget, setDeleteTarget] = useState<LeadRecord | null>(null);

  const { data, isLoading } = useGetLeadsQuery({
    page,
    limit: 12,
    sortBy,
    sortOrder,
    ...(globalSearch ? { search: globalSearch } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(sourceFilter ? { source: sourceFilter } : {}),
  });

  const { data: teamData } = useGetTeamMembersQuery({});
  const [createLead, { isLoading: creating }] = useCreateLeadMutation();
  const [updateLead, { isLoading: updating }] = useUpdateLeadMutation();
  const [deleteLead, { isLoading: deleting }] = useDeleteLeadMutation();
  const [bulkAssign, { isLoading: assigning }] = useBulkAssignLeadsMutation();
  const [importCsv, { isLoading: importing }] = useImportLeadsCsvMutation();

  const leads = data?.data?.leads || [];
  const pagination = data?.data?.pagination;
  const team = teamData?.data?.users || [];

  const openCreateModal = () => {
    setEditingLead(null);
    setFormState(emptyLeadForm);
    setModalOpen(true);
  };

  const openEditModal = (lead: LeadRecord) => {
    setEditingLead(lead);
    setFormState({
      fullName: lead.fullName,
      email: lead.email || '',
      phone: lead.phone || '',
      companyName: lead.companyName || '',
      source: lead.source,
      industry: lead.industry || '',
      budget: lead.budget || 0,
      location: lead.location || '',
      description: lead.description || '',
      status: lead.status,
      priority: lead.priority,
      assignedTo: lead.assignedTo?.id || '',
      whatsappOptIn: Boolean(lead.whatsappOptIn),
    });
    setModalOpen(true);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLead) {
        await updateLead({ id: editingLead.id, body: formState }).unwrap();
        dispatch(addToast({ title: 'Lead updated', variant: 'success' }));
      } else {
        await createLead(formState).unwrap();
        dispatch(addToast({ title: 'Lead created', variant: 'success' }));
      }
      setModalOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Could not save lead';
      dispatch(addToast({ title: 'Error', description: msg, variant: 'error' }));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLead(deleteTarget.id).unwrap();
      dispatch(addToast({ title: 'Lead deleted', variant: 'success' }));
      setDeleteTarget(null);
    } catch {
      dispatch(addToast({ title: 'Failed to delete lead', variant: 'error' }));
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkAssignee || selectedIds.length === 0) return;
    try {
      const res = await bulkAssign({
        leadIds: selectedIds,
        assignedTo: bulkAssignee,
      }).unwrap();
      dispatch(
        addToast({
          title: `Assigned ${res.data.updatedCount} lead(s)`,
          variant: 'success',
        })
      );
      setSelectedIds([]);
    } catch {
      dispatch(addToast({ title: 'Bulk assignment failed', variant: 'error' }));
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await importCsv(fd).unwrap();
      dispatch(
        addToast({
          title: 'CSV Imported',
          description: `${res.data.imported} imported, ${res.data.skippedDuplicates} duplicates skipped`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(addToast({ title: 'CSV import failed', variant: 'error' }));
    }
    e.target.value = '';
  };

  const handleExportCsv = async () => {
    const token = accessToken || localStorage.getItem('leadflow_access_token');
    const res = await fetch(`${API_BASE_URL}/leads/export/csv`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    });
    if (!res.ok) {
      dispatch(addToast({ title: 'CSV export failed or restricted', variant: 'error' }));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leadflow-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Leads</h1>
          <p className="text-sm text-slate-500">
            Search, filter, assign, and manage your sales prospects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Upload className="h-4 w-4" />
            <span>{importing ? 'Importing...' : 'Import CSV'}</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCsvUpload}
              disabled={importing}
            />
          </label>

          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>

          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setPage(1);
                dispatch(setGlobalSearch(e.target.value));
              }}
              placeholder="Search name, email, phone, company..."
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
          >
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            value={priorityFilter}
            onChange={(e) => {
              setPage(1);
              setPriorityFilter(e.target.value);
            }}
          >
            <option value="">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>

          <Select
            value={sourceFilter}
            onChange={(e) => {
              setPage(1);
              setSourceFilter(e.target.value);
            }}
          >
            <option value="">All Sources</option>
            {LEAD_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </Select>

          <Select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order as 'asc' | 'desc');
            }}
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="budget:desc">Highest Budget</option>
            <option value="fullName:asc">Name A–Z</option>
          </Select>
        </CardContent>
      </Card>

      {/* Bulk Action Bar */}
      {isManager && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 dark:border-indigo-900 dark:bg-indigo-950/40">
          <span className="text-sm font-medium text-indigo-900 dark:text-indigo-200">
            {selectedIds.length} lead(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Select
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="h-9 w-52"
            >
              <option value="">Select employee...</option>
              {team.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              onClick={handleBulkAssign}
              loading={assigning}
              disabled={!bulkAssignee}
            >
              Bulk Assign
            </Button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <Card>
        {isLoading ? (
          <CardContent className="space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full" />
            ))}
          </CardContent>
        ) : leads.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No leads found"
              description="Create your first lead or adjust your active filters."
              action={
                <Button onClick={openCreateModal}>
                  <Plus className="h-4 w-4" /> Add First Lead
                </Button>
              }
            />
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  {isManager && (
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={
                          leads.length > 0 && selectedIds.length === leads.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? leads.map((l) => l.id) : []
                          )
                        }
                      />
                    </th>
                  )}
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    {isManager && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                        />
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/leads/${lead.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
                      >
                        {lead.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {lead.companyName || lead.email || lead.phone || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {lead.source}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={STATUS_COLORS[lead.status]}>
                        {lead.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={PRIORITY_COLORS[lead.priority]}>
                        {lead.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatCurrency(lead.budget)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {lead.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(lead.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/dashboard/leads/${lead.id}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(lead)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(lead)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm dark:border-slate-800">
            <span className="text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
              total)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLead ? 'Edit Lead' : 'Add New Lead'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveLead} className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            value={formState.fullName}
            onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={formState.email}
            onChange={(e) => setFormState({ ...formState, email: e.target.value })}
          />
          <Input
            label="Phone"
            value={formState.phone}
            onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
          />
          <Input
            label="Company Name"
            value={formState.companyName}
            onChange={(e) =>
              setFormState({ ...formState, companyName: e.target.value })
            }
          />
          <Select
            label="Lead Source"
            value={formState.source}
            onChange={(e) =>
              setFormState({ ...formState, source: e.target.value as LeadSource })
            }
          >
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Input
            label="Industry"
            value={formState.industry}
            onChange={(e) => setFormState({ ...formState, industry: e.target.value })}
          />
          <Input
            label="Estimated Budget ($)"
            type="number"
            min={0}
            value={formState.budget}
            onChange={(e) =>
              setFormState({ ...formState, budget: Number(e.target.value) })
            }
          />
          <Input
            label="Location"
            value={formState.location}
            onChange={(e) => setFormState({ ...formState, location: e.target.value })}
          />
          <Select
            label="Status"
            value={formState.status}
            onChange={(e) =>
              setFormState({ ...formState, status: e.target.value as LeadStatus })
            }
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            label="Priority"
            value={formState.priority}
            onChange={(e) =>
              setFormState({ ...formState, priority: e.target.value as LeadPriority })
            }
          >
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>

          {isManager && (
            <div className="sm:col-span-2">
              <Select
                label="Assign To Employee"
                value={formState.assignedTo}
                onChange={(e) =>
                  setFormState({ ...formState, assignedTo: e.target.value })
                }
              >
                <option value="">Unassigned</option>
                {team.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role.replace('_', ' ')})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="sm:col-span-2">
            <Textarea
              label="Notes / Description"
              rows={3}
              value={formState.description}
              onChange={(e) =>
                setFormState({ ...formState, description: e.target.value })
              }
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2 dark:text-slate-300">
            <input
              type="checkbox"
              checked={formState.whatsappOptIn}
              onChange={(e) =>
                setFormState({ ...formState, whatsappOptIn: e.target.checked })
              }
            />
            Lead has provided WhatsApp messaging opt-in consent
          </label>

          <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creating || updating}>
              {editingLead ? 'Save Changes' : 'Create Lead'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Lead"
        description={`Are you sure you want to delete "${deleteTarget?.fullName}"?`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
