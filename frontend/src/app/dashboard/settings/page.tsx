'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import {
  useGetAuditLogsQuery,
  useGetOrganizationQuery,
  useGetPlatformOverviewQuery,
  useUpdateOrganizationMutation,
  useUpdateOrgStatusMutation,
  useUploadOrganizationLogoMutation,
} from '@/features/integrations/workspaceApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { BACKEND_ORIGIN } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';
import { addToast } from '@/store/uiSlice';

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isOwner =
    user?.role === 'organization_owner' || user?.role === 'super_admin';
  const isSuperAdmin = user?.role === 'super_admin';
  const canViewAudit = isOwner || user?.role === 'manager';

  const { data: orgData } = useGetOrganizationQuery();
  const [updateOrg, { isLoading: saving }] = useUpdateOrganizationMutation();
  const [uploadLogo, { isLoading: uploadingLogo }] =
    useUploadOrganizationLogoMutation();
  const { data: auditData } = useGetAuditLogsQuery(undefined, {
    skip: !canViewAudit,
  });
  const { data: platformData } = useGetPlatformOverviewQuery(undefined, {
    skip: !isSuperAdmin,
  });
  const [updateOrgStatus] = useUpdateOrgStatusMutation();

  const org = orgData?.data?.organization;

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [website, setWebsite] = useState('');
  const [phone, setPhone] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [allowEmployeeCsvExport, setAllowEmployeeCsvExport] = useState(false);

  useEffect(() => {
    if (org) {
      setName(org.name || '');
      setIndustry(org.industry || '');
      setWebsite((org as unknown as Record<string, string>).website || '');
      setPhone((org as unknown as Record<string, string>).phone || '');
      setTimezone(org.timezone || 'UTC');
      setAllowEmployeeCsvExport(
        Boolean(org.preferences?.allowEmployeeCsvExport)
      );
    }
  }, [org]);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateOrg({
      name,
      industry,
      website,
      phone,
      timezone,
      preferences: { allowEmployeeCsvExport },
    }).unwrap();
    dispatch(addToast({ title: 'Organization settings updated', variant: 'success' }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    await uploadLogo(fd).unwrap();
    dispatch(addToast({ title: 'Company logo updated', variant: 'success' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Organization Settings
        </h1>
        <p className="text-sm text-slate-500">
          Configure company details, logo, security preferences, and audit logs.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Company Profile & Preferences</h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            {org?.logoUrl ? (
              <img
                src={`${BACKEND_ORIGIN}${org.logoUrl}`}
                alt="Organization logo"
                className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-600">
                {(org?.name || 'LF').slice(0, 2).toUpperCase()}
              </div>
            )}
            {isOwner && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Upload className="h-4 w-4" />
                <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </label>
            )}
          </div>

          <form onSubmit={handleSaveOrg} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Organization Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isOwner}
              required
            />
            <Input
              label="Industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              disabled={!isOwner}
            />
            <Input
              label="Website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              disabled={!isOwner}
            />
            <Input
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!isOwner}
            />
            <Input
              label="Timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={!isOwner}
            />

            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={allowEmployeeCsvExport}
                  disabled={!isOwner}
                  onChange={(e) => setAllowEmployeeCsvExport(e.target.checked)}
                />
                Allow employees to export CSV lead lists
              </label>
            </div>

            {isOwner && (
              <div className="sm:col-span-2">
                <Button type="submit" loading={saving}>
                  Save Settings
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Super Admin Platform Panel */}
      {isSuperAdmin && platformData?.data && (
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Shield className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold">
              Super Admin — Platform Organizations
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <p className="text-xs text-slate-500">Total Orgs</p>
                <p className="text-xl font-bold">
                  {platformData.data.stats.totalOrganizations}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <p className="text-xs text-slate-500">Total Users</p>
                <p className="text-xl font-bold">
                  {platformData.data.stats.totalUsers}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <p className="text-xs text-slate-500">Total Leads</p>
                <p className="text-xl font-bold">
                  {platformData.data.stats.totalLeads}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <p className="text-xs text-slate-500">Collected Revenue</p>
                <p className="text-xl font-bold">
                  ${platformData.data.stats.totalCollectedRevenue}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {platformData.data.organizations.map((item) => (
                <div
                  key={String(item.id)}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{String(item.name)}</p>
                    <p className="text-xs text-slate-500">
                      Plan: {String(item.planCode)} · Status: {String(item.status)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={item.status === 'active' ? 'outline' : 'primary'}
                    onClick={() =>
                      updateOrgStatus({
                        id: String(item.id),
                        status: item.status === 'active' ? 'suspended' : 'active',
                      })
                    }
                  >
                    {item.status === 'active' ? 'Suspend' : 'Activate'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Logs */}
      {canViewAudit && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Organization Audit Logs</h2>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {(auditData?.data || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No audit entries yet.</p>
            ) : (
              (auditData?.data || []).slice(0, 20).map((log) => (
                <div
                  key={String(log.id)}
                  className="flex items-center justify-between px-6 py-3 text-sm"
                >
                  <div>
                    <span className="font-medium">{String(log.action)}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      by {String(log.actorEmail || 'system')}
                    </span>
                  </div>
                  <Badge className="bg-slate-100 text-slate-700">
                    {formatDateTime(String(log.createdAt))}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
