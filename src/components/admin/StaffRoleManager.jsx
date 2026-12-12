'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Users,
  Trash2,
  Shield,
  Check,
  Loader2,
  AlertCircle,
  KeyRound,
  X,
  MessageSquare,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  ASSIGNABLE_ROLES,
  ROLE_LABELS,
  PERMISSIONS,
} from '@/lib/permissions';
import { cn } from '@/lib/utils';

const CATALOG_PERMISSION_CONTROLS = [
  { key: PERMISSIONS.VIEW_PRODUCTS, label: 'View Products' },
  { key: PERMISSIONS.MANAGE_PRODUCTS, label: 'Update Prices & Photos' },
  { key: PERMISSIONS.VIEW_CATEGORIES, label: 'View Categories' },
  { key: PERMISSIONS.MANAGE_CATEGORIES, label: 'Manage Categories' },
];

export default function StaffRoleManager({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [roleMatrix, setRoleMatrix] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  // Create employee account form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [role, setRole] = useState('CATALOG_MANAGER');
  const [initialMessagesAccess, setInitialMessagesAccess] = useState(false);
  const [creating, setCreating] = useState(false);

  // Password reset & permissions inline state
  const [resetUserId, setResetUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [savingRoleFor, setSavingRoleFor] = useState(null);
  const [togglingMsgFor, setTogglingMsgFor] = useState(null);
  const [savingMatrix, setSavingMatrix] = useState(false);

  const isOwner = currentUser?.role === 'OWNER';

  const flashStatus = (msg) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(''), 3000);
  };

  const loadStaffAndRoles = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [usersRes, rolesRes] = await Promise.all([
        fetch('/api/users', { cache: 'no-store' }),
        fetch('/api/roles', { cache: 'no-store' }),
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (Array.isArray(usersData)) setUsers(usersData);
      }
      if (rolesRes.ok) {
        const rolesData = await rolesRes.json();
        if (rolesData?.roles) setRoleMatrix(rolesData.roles);
      }
    } catch {
      setErrorMsg('Failed to load employee accounts and role matrix.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaffAndRoles();
  }, [loadStaffAndRoles]);

  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !email.trim() || password.length < 6) {
      setErrorMsg(
        'Provide employee name, valid email, and a password of at least 6 characters.'
      );
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          canHandleMessages: isOwner ? initialMessagesAccess : false,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to create employee account.');
      }

      setName('');
      setEmail('');
      setPassword('');
      setRole('CATALOG_MANAGER');
      setInitialMessagesAccess(false);
      flashStatus(`Employee account created for ${payload.name}.`);
      loadStaffAndRoles();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to create employee.');
    } finally {
      setCreating(false);
    }
  };

  const handleChangeEmployeeRole = async (userId, nextRole) => {
    setErrorMsg('');
    setSavingRoleFor(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to update employee role.');
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: payload.role } : u))
      );
      flashStatus(`Updated role for ${payload.name}.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to update role.');
    } finally {
      setSavingRoleFor(null);
    }
  };

  const handleResetPassword = async (userId) => {
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    setErrorMsg('');
    setSavingRoleFor(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to update password.');
      }
      setResetUserId(null);
      setNewPassword('');
      flashStatus(`Password updated for ${payload.name}.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update password.');
    } finally {
      setSavingRoleFor(null);
    }
  };

  const handleDeleteEmployee = async (staffUser) => {
    if (
      !window.confirm(
        `Revoke access and delete employee account "${staffUser.name}"?`
      )
    ) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch(`/api/users/${staffUser.id}`, {
        method: 'DELETE',
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to delete employee.');
      }
      setUsers((prev) => prev.filter((u) => u.id !== staffUser.id));
      flashStatus(`Removed account for ${staffUser.name}.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete employee.');
    }
  };

  const handleToggleMessagesAccess = async (staffUser) => {
    if (!isOwner || staffUser.role === 'OWNER') return;
    const nextValue = !Boolean(staffUser.canHandleMessages);
    setErrorMsg('');
    setTogglingMsgFor(staffUser.id);
    try {
      const res = await fetch(`/api/users/${staffUser.id}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canHandleMessages: nextValue }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error || 'Failed to update Messages Access permission.'
        );
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === staffUser.id
            ? { ...u, canHandleMessages: Boolean(payload.canHandleMessages) }
            : u
        )
      );
      flashStatus(
        `Messages Access ${payload.canHandleMessages ? 'enabled' : 'disabled'} for ${payload.name}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to update Messages Access.');
    } finally {
      setTogglingMsgFor(null);
    }
  };

  const handleToggleRolePermission = async (roleKey, permKey) => {
    if (!roleMatrix || currentUser?.role !== 'OWNER') return;
    const currentList = Array.isArray(roleMatrix[roleKey])
      ? roleMatrix[roleKey]
      : [];
    const exists = currentList.includes(permKey);
    const nextList = exists
      ? currentList.filter((p) => p !== permKey)
      : [...currentList, permKey];

    setSavingMatrix(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/roles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: roleKey,
          permissions: nextList,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to update role permissions.');
      }
      if (payload?.roles) {
        setRoleMatrix(payload.roles);
      }
      flashStatus(`Permissions updated for ${ROLE_LABELS[roleKey] || roleKey}.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update role permissions.');
    } finally {
      setSavingMatrix(false);
    }
  };

  return (
    <div className="space-y-8">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-elevated px-4 py-3 text-xs text-ink-primary"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-xs font-medium text-ink-primary">
          <Check className="h-4 w-4 text-accent" strokeWidth={2} />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Employee Account Card */}
        <form
          onSubmit={handleCreateEmployee}
          className="liquid-glass space-y-4 self-start rounded-2xl p-6 lg:col-span-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
              <UserPlus className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">
                Create Employee Access
              </h3>
              <p className="text-[11px] text-ink-secondary">
                Provision staff credentials and assign their position
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="emp-name"
              className="block text-xs font-medium text-ink-secondary"
            >
              Employee Name *
            </label>
            <input
              id="emp-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sarah Jenkins"
              className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="emp-email"
              className="block text-xs font-medium text-ink-secondary"
            >
              Work Email *
            </label>
            <input
              id="emp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sarah@store.com"
              className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 px-3.5 text-xs text-ink-primary placeholder:text-ink-muted"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="emp-pass"
              className="block text-xs font-medium text-ink-secondary"
            >
              Initial Password *
            </label>
            <div className="relative">
              <input
                id="emp-pass"
                type={showCreatePassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated/80 ps-3.5 pe-10 text-xs text-ink-primary placeholder:text-ink-muted"
              />
              <button
                type="button"
                onClick={() => setShowCreatePassword((prev) => !prev)}
                aria-label={
                  showCreatePassword ? 'Hide password' : 'Show password'
                }
                title={showCreatePassword ? 'Hide password' : 'Show password'}
                className="focus-ring absolute end-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary"
              >
                {showCreatePassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.85} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.85} />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="emp-role"
              className="block text-xs font-medium text-ink-secondary"
            >
              Assigned Role / Position *
            </label>
            <select
              id="emp-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="focus-ring h-10 w-full rounded-xl border border-line-subtle bg-elevated px-3 text-xs text-ink-primary"
            >
              {ASSIGNABLE_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {ROLE_LABELS[roleKey] || roleKey}
                </option>
              ))}
            </select>
          </div>

          {isOwner && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line-subtle bg-elevated/60 px-3.5 py-2.5">
              <div className="min-w-0">
                <label
                  htmlFor="emp-msg-access"
                  className="block cursor-pointer text-xs font-medium text-ink-primary"
                >
                  Messages Access
                </label>
                <p className="text-[10px] text-ink-muted">
                  Allow accepting orders &amp; live client chat
                </p>
              </div>
              <button
                id="emp-msg-access"
                type="button"
                role="switch"
                aria-checked={initialMessagesAccess}
                onClick={() => setInitialMessagesAccess((prev) => !prev)}
                className={cn(
                  'focus-ring relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200',
                  initialMessagesAccess
                    ? 'border-accent bg-accent'
                    : 'border-line-strong bg-surface'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                    initialMessagesAccess ? 'translate-x-5' : 'translate-x-1'
                  )}
                />
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-xs font-semibold text-accent-fg shadow-sm transition-colors duration-200 hover:bg-accent-hover disabled:opacity-60"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.9} />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" strokeWidth={1.85} />
                <span>Create Employee Account</span>
              </>
            )}
          </button>
        </form>

        {/* Active Accounts & Role Assignment Directory */}
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" strokeWidth={1.8} />
              <h3 className="text-sm font-semibold text-ink-primary">
                Team Accounts &amp; Assigned Positions
              </h3>
            </div>
            <span className="num-tabular text-xs text-ink-muted">
              {users.length} {users.length === 1 ? 'account' : 'accounts'}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 w-full rounded-2xl border border-line-subtle skeleton-shimmer"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {users.map((staff) => {
                const isOwnerAccount = staff.role === 'OWNER';
                const isResetting = resetUserId === staff.id;
                const isBusy = savingRoleFor === staff.id;

                return (
                  <div
                    key={staff.id}
                    className="liquid-card rounded-2xl p-4"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink-primary">
                            {staff.name}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                              isOwnerAccount
                                ? 'border border-accent-border bg-accent-soft text-accent'
                                : 'border border-line-strong bg-elevated text-ink-secondary'
                            )}
                          >
                            {ROLE_LABELS[staff.role] || staff.role}
                          </span>
                        </div>
                        <p className="mt-0.5 break-all text-xs text-ink-muted">
                          {staff.email}
                        </p>
                      </div>

                      {isOwnerAccount ? (
                        <div className="inline-flex self-start items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3 py-1.5 text-[11px] font-medium text-accent sm:self-auto">
                          <Shield className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
                          <span>Full Owner &amp; Messages Access</span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Owner-Controlled Messages Access Toggle Switch */}
                          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-subtle bg-elevated/70 px-3 py-1.5 sm:min-h-[36px]">
                            <MessageSquare
                              className={cn(
                                'h-3.5 w-3.5 shrink-0',
                                staff.canHandleMessages
                                  ? 'text-accent'
                                  : 'text-ink-muted'
                              )}
                              strokeWidth={1.85}
                            />
                            <span className="text-[11px] font-medium text-ink-secondary">
                              Messages Access
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={Boolean(staff.canHandleMessages)}
                              aria-label={`Toggle Messages Access for ${staff.name}`}
                              disabled={!isOwner || togglingMsgFor === staff.id}
                              onClick={() => handleToggleMessagesAccess(staff)}
                              className={cn(
                                'focus-ring relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200',
                                staff.canHandleMessages
                                  ? 'border-accent bg-accent'
                                  : 'border-line-strong bg-surface',
                                !isOwner || togglingMsgFor === staff.id
                                  ? 'cursor-not-allowed opacity-60'
                                  : 'cursor-pointer'
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200',
                                  staff.canHandleMessages
                                    ? 'translate-x-4'
                                    : 'translate-x-0.5'
                                )}
                              />
                            </button>
                          </div>

                          <select
                            aria-label={`Change role for ${staff.name}`}
                            value={staff.role}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleChangeEmployeeRole(staff.id, e.target.value)
                            }
                            className="focus-ring min-h-[44px] flex-1 rounded-xl border border-line-strong bg-elevated px-3 text-xs font-medium text-ink-primary sm:min-h-[36px] sm:flex-none"
                          >
                            {ASSIGNABLE_ROLES.map((roleKey) => (
                              <option key={roleKey} value={roleKey}>
                                {ROLE_LABELS[roleKey] || roleKey}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              setResetUserId(isResetting ? null : staff.id);
                              setNewPassword('');
                              setShowResetPassword(false);
                            }}
                            title="Reset password"
                            className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line-subtle bg-elevated/70 px-3 text-xs text-ink-secondary hover:border-line-strong hover:text-ink-primary sm:min-h-[36px]"
                          >
                            <KeyRound className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Password</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteEmployee(staff)}
                            aria-label={`Delete ${staff.name}`}
                            className="focus-ring flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line-subtle bg-elevated/70 text-ink-muted hover:border-line-strong hover:text-ink-primary sm:min-h-[36px] sm:min-w-[36px]"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>
                      )}
                    </div>

                    {isResetting && !isOwnerAccount && (
                      <div className="mt-3 flex items-center gap-2 border-t border-line-subtle pt-3">
                        <div className="relative flex-1">
                          <input
                            type={showResetPassword ? 'text' : 'password'}
                            minLength={6}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="New password (min 6 chars)"
                            className="focus-ring h-9 w-full rounded-xl border border-line-subtle bg-elevated ps-3 pe-10 text-xs text-ink-primary"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetPassword((prev) => !prev)}
                            aria-label={
                              showResetPassword
                                ? 'Hide password'
                                : 'Show password'
                            }
                            title={
                              showResetPassword
                                ? 'Hide password'
                                : 'Show password'
                            }
                            className="focus-ring absolute end-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary"
                          >
                            {showResetPassword ? (
                              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.85} />
                            ) : (
                              <Eye className="h-3.5 w-3.5" strokeWidth={1.85} />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResetPassword(staff.id)}
                          className="focus-ring rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg"
                        >
                          Update
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Owner Role Permission Matrix */}
          {currentUser?.role === 'OWNER' && roleMatrix && (
            <div className="liquid-glass mt-6 rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                    Position Capabilities Matrix
                  </h4>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Customize catalog access per employee position
                  </p>
                </div>
                {savingMatrix && (
                  <Loader2
                    className="h-4 w-4 animate-spin text-accent"
                    strokeWidth={1.8}
                  />
                )}
              </div>

              <div className="w-full overflow-x-auto">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {ASSIGNABLE_ROLES.map((roleKey) => {
                  const activePerms = roleMatrix[roleKey] || [];
                  return (
                    <div
                      key={roleKey}
                      className="rounded-xl border border-line-subtle bg-surface/75 p-3.5"
                    >
                      <div className="mb-2.5 text-xs font-semibold text-ink-primary">
                        {ROLE_LABELS[roleKey] || roleKey}
                      </div>
                      <div className="space-y-2">
                        {CATALOG_PERMISSION_CONTROLS.map((perm) => {
                          const enabled = activePerms.includes(perm.key);
                          return (
                            <button
                              key={perm.key}
                              type="button"
                              disabled={savingMatrix}
                              onClick={() =>
                                handleToggleRolePermission(roleKey, perm.key)
                              }
                              className="focus-ring flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition-colors hover:bg-elevated"
                            >
                              <span
                                className={
                                  enabled
                                    ? 'font-medium text-ink-primary'
                                    : 'text-ink-muted'
                                }
                              >
                                {perm.label}
                              </span>
                              <span
                                className={cn(
                                  'flex h-4 w-4 items-center justify-center rounded border transition-colors',
                                  enabled
                                    ? 'border-accent bg-accent text-accent-fg'
                                    : 'border-line-strong bg-elevated'
                                )}
                              >
                                {enabled && (
                                  <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
