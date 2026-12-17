'use client';

import React, { useState } from 'react';
import { Plus, Trash2, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge, Modal, Skeleton } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/Input';
import {
  useGetTeamMembersQuery,
  useInviteEmployeeMutation,
  useRemoveEmployeeMutation,
  useRevokeInvitationMutation,
  useUpdateEmployeeMutation,
} from '@/features/employees/employeesApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';

export default function EmployeesPage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);
  const canManageTeam =
    currentUser?.role === 'organization_owner' ||
    currentUser?.role === 'super_admin';

  const { data, isLoading } = useGetTeamMembersQuery({});
  const [inviteEmployee, { isLoading: inviting }] = useInviteEmployeeMutation();
  const [updateEmployee] = useUpdateEmployeeMutation();
  const [removeEmployee] = useRemoveEmployeeMutation();
  const [revokeInvitation] = useRevokeInvitationMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'employee' | 'manager' | 'organization_owner'>(
    'employee'
  );
  const [jobTitle, setJobTitle] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');

  const users = data?.data?.users || [];
  const pendingInvitations = data?.data?.pendingInvitations || [];

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await inviteEmployee({
        name,
        email,
        role,
        jobTitle,
        ...(temporaryPassword ? { temporaryPassword } : {}),
      }).unwrap();
      const preview = res.data?.inviteTokenPreview as string | undefined;
      dispatch(
        addToast({
          title: temporaryPassword ? 'Team member created' : 'Invitation sent',
          description: preview ? `Dev invite token: ${preview}` : undefined,
          variant: 'success',
        })
      );
      setModalOpen(false);
      setName('');
      setEmail('');
      setJobTitle('');
      setTemporaryPassword('');
    } catch (err: unknown) {
      dispatch(
        addToast({
          title: 'Failed to add member',
          description:
            (err as { data?: { message?: string } })?.data?.message ||
            'Check plan limits or email',
          variant: 'error',
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Employees & Roles
          </h1>
          <p className="text-sm text-slate-500">
            Manage your organization&apos;s team members, roles, and pending invitations.
          </p>
        </div>

        {canManageTeam && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add / Invite Member
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <UserCheck className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold">
            Active & Organization Members ({users.length})
          </h2>
        </CardHeader>
        {isLoading ? (
          <CardContent>
            <Skeleton className="h-40 w-full" />
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Job Title</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  {canManageTeam && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((member) => (
                  <tr key={member.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {member.jobTitle || '—'}
                    </td>
                    <td className="px-4 py-3">
                      {canManageTeam && member.id !== currentUser?.id ? (
                        <select
                          value={member.role}
                          onChange={(e) =>
                            updateEmployee({
                              id: member.id,
                              body: { role: e.target.value },
                            })
                          }
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="employee">Employee</option>
                          <option value="manager">Manager</option>
                          <option value="organization_owner">Owner</option>
                        </select>
                      ) : (
                        <Badge className="bg-indigo-100 text-indigo-700">
                          {member.role.replace('_', ' ')}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          member.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    {canManageTeam && (
                      <td className="px-4 py-3 text-right">
                        {member.id !== currentUser?.id && member.isActive && (
                          <button
                            type="button"
                            onClick={() => removeEmployee(member.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Deactivate member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {pendingInvitations.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Pending Invitations</h2>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {pendingInvitations.map((inv) => (
              <div
                key={String(inv.id)}
                className="flex items-center justify-between px-6 py-3"
              >
                <div>
                  <p className="text-sm font-medium">{String(inv.name)}</p>
                  <p className="text-xs text-slate-500">
                    {String(inv.email)} · Role: {String(inv.role)}
                  </p>
                </div>
                {canManageTeam && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => revokeInvitation(String(inv.id))}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add or Invite Team Member"
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Work Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Select
            label="Role"
            value={role}
            onChange={(e) =>
              setRole(
                e.target.value as 'employee' | 'manager' | 'organization_owner'
              )
            }
          >
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="organization_owner">Organization Owner</option>
          </Select>
          <Input
            label="Job Title (Optional)"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Sales Executive"
          />
          <Input
            label="Temporary Password (Optional — leave blank to send invite token)"
            type="password"
            value={temporaryPassword}
            onChange={(e) => setTemporaryPassword(e.target.value)}
            placeholder="Minimum 8 characters for instant activation"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={inviting}>
              Submit
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
