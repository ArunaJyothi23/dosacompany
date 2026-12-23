'use client';

import React, { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { Users, Plus, Edit2, Trash2, X, Check, Shield, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import {
  AdminAccount,
  AdminRole,
  ROLE_LABELS,
  getManagedAccounts,
  getSession,
  saveManagedAccounts,
} from '@/lib/adminAuth';
import { LOCATIONS, LocationId } from '@/lib/locations';

const ROLE_COLORS: Record<AdminRole, { color: string; bg: string; desc: string }> = {
  SUPER_ADMIN: { color: '#D4B275', bg: 'rgba(212,178,117,0.18)', desc: 'Full control including Delete, Integrations & all accounts' },
  CENTRAL_OPS: { color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)', desc: 'Watan Admin — manages all 4 branches (no delete, no secret keys)' },
  RESTAURANT_MANAGER: { color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', desc: 'Branch Manager — locked to assigned branch' },
  ORDER_MANAGER: { color: '#06B6D4', bg: 'rgba(6,182,212,0.15)', desc: 'Manages incoming orders' },
  KITCHEN_STAFF: { color: '#10984B', bg: 'rgba(16,152,75,0.15)', desc: 'Kitchen display tickets only' },
  DELIVERY_MANAGER: { color: '#F59E0B', bg: 'rgba(245,158,11,0.15)', desc: 'Delivery orders & drivers' },
  FINANCE: { color: '#EC4899', bg: 'rgba(236,72,153,0.15)', desc: 'Payments & refunds reporting' },
};

function UserModal({
  account,
  isSuperAdmin,
  onClose,
  onSave,
}: {
  account: AdminAccount | null;
  isSuperAdmin: boolean;
  onClose: () => void;
  onSave: (acc: AdminAccount, prevEmail?: string) => void;
}) {
  const isNew = !account;
  const [form, setForm] = useState<AdminAccount>(
    account ?? {
      email: '',
      password: '',
      name: '',
      role: 'RESTAURANT_MANAGER',
      roleLabel: ROLE_LABELS.RESTAURANT_MANAGER,
      locationId: 'southall',
    }
  );
  const [showPass, setShowPass] = useState(true);

  const allowedRoles = (Object.keys(ROLE_LABELS) as AdminRole[]).filter(
    (r) => isSuperAdmin || r !== 'SUPER_ADMIN'
  );

  const handleRoleChange = (role: AdminRole) => {
    setForm((f) => ({
      ...f,
      role,
      roleLabel: role === 'CENTRAL_OPS' ? 'Watan Admin' : ROLE_LABELS[role],
      locationId: role === 'SUPER_ADMIN' || role === 'CENTRAL_OPS' || role === 'FINANCE' ? 'all' : f.locationId === 'all' ? 'southall' : f.locationId,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)' }}>
      <div className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--admin-border)' }}>
          <h2 className="font-extrabold text-admin-foreground text-lg">{isNew ? 'Add New User' : 'Edit Username & Password'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-admin-muted hover:bg-white/5"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-admin-muted mb-1.5 uppercase tracking-wide">Full Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-admin-foreground border outline-none focus:border-primary" style={{ background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' }} />
          </div>
          <div>
            <label className="block text-xs font-bold text-admin-muted mb-1.5 uppercase tracking-wide">Username / Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-admin-foreground border outline-none focus:border-primary" style={{ background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' }} />
          </div>
          <div>
            <label className="block text-xs font-bold text-admin-muted mb-1.5 uppercase tracking-wide">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2.5 pr-10 rounded-xl text-sm font-mono font-semibold text-admin-foreground border outline-none focus:border-primary" style={{ background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' }} />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-admin-muted">{showPass ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-admin-muted mb-1.5 uppercase tracking-wide">Role</label>
            <select value={form.role} onChange={(e) => handleRoleChange(e.target.value as AdminRole)} className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-admin-foreground border outline-none focus:border-primary" style={{ background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' }}>
              {allowedRoles.map((r) => (
                <option key={r} value={r}>{r === 'CENTRAL_OPS' ? 'Watan Admin (Client)' : ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-admin-muted mb-1.5 uppercase tracking-wide">Assigned Branch</label>
            <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value as LocationId | 'all' })} className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-admin-foreground border outline-none focus:border-primary" style={{ background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' }}>
              <option value="all">All 4 Branches</option>
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 p-5 border-t" style={{ borderColor: 'var(--admin-border)' }}>
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-bold text-admin-muted hover:bg-white/5">Cancel</button>
          <button
            disabled={!form.name.trim() || !form.email.trim() || !form.password.trim()}
            onClick={() => {
              onSave(form, account?.email);
              onClose();
            }}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white flex items-center gap-2 disabled:opacity-50"
            style={{ background: 'var(--primary)' }}
          >
            <Check size={15} /> {isNew ? 'Create User' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [editTarget, setEditTarget] = useState<AdminAccount | null | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setIsSuperAdmin(getSession()?.role === 'SUPER_ADMIN');
    setAccounts(getManagedAccounts());
  }, []);

  // Admin (non-Super Admin) CANNOT see SUPER_ADMIN accounts at all!
  const visibleAccounts = accounts.filter((a) => isSuperAdmin || a.role !== 'SUPER_ADMIN');

  const handleSave = (updated: AdminAccount, prevEmail?: string) => {
    const next = prevEmail
      ? accounts.map((a) => (a.email === prevEmail ? updated : a))
      : [...accounts, updated];
    setAccounts(next);
    saveManagedAccounts(next);
    setSavedMsg(`Saved credentials for ${updated.name} — ready to sign in!`);
    setTimeout(() => setSavedMsg(''), 3500);
  };

  const handleDelete = (email: string) => {
    if (!isSuperAdmin) return;
    if (!confirm(`Delete account ${email}?`)) return;
    const next = accounts.filter((a) => a.email !== email);
    setAccounts(next);
    saveManagedAccounts(next);
    setSavedMsg(`Deleted ${email}.`);
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const visibleRoles = (Object.keys(ROLE_LABELS) as AdminRole[]).filter(
    (r) => isSuperAdmin || r !== 'SUPER_ADMIN'
  );

  return (
    <AdminLayout activePage="users">
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary/15">
              <Users size={20} className="text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-admin-foreground">Users &amp; Roles</h1>
              <p className="text-xs text-admin-muted mt-0.5">{visibleAccounts.length} accounts</p>
            </div>
          </div>
          <button onClick={() => setEditTarget(null)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: 'var(--primary)' }}>
            <Plus size={16} /> Add User
          </button>
        </div>

        {savedMsg && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm font-semibold bg-secondary/15 text-secondary border border-secondary/30 flex items-center gap-2">
            <Check size={16} /> {savedMsg}
          </div>
        )}

        <div className="flex gap-1 mb-6 p-1 rounded-xl" style={{ background: 'var(--admin-bg)' }}>
          {[{ id: 'users', label: 'Users & Credentials' }, { id: 'roles', label: 'Roles & Permissions' }].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as 'users' | 'roles')} className="flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors" style={{ background: activeTab === tab.id ? 'var(--admin-card)' : 'transparent', color: activeTab === tab.id ? 'var(--admin-foreground)' : 'var(--admin-muted)' }}>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'users' && (
          <div className="space-y-3">
            {visibleAccounts.map((acc) => {
              const rc = ROLE_COLORS[acc.role];
              const isShown = Boolean(revealed[acc.email]);
              return (
                <div key={acc.email} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-lg flex-shrink-0" style={{ background: rc.bg, color: rc.color }}>
                    {acc.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-admin-foreground">{acc.name}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: rc.bg, color: rc.color }}>{acc.roleLabel}</span>
                      <span className="text-[11px] font-semibold text-admin-muted capitalize">· {acc.locationId === 'all' ? 'All branches' : acc.locationId.replace('-', ' ')}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs">
                      <span className="flex items-center gap-1.5 text-admin-muted"><Mail size={12} className="text-primary" /> {acc.email}</span>
                      <span className="flex items-center gap-1.5 font-mono text-admin-foreground">
                        <Lock size={12} className="text-primary" />
                        {isShown ? acc.password : '••••••••••'}
                        <button
                          type="button"
                          onClick={() => setRevealed((p) => ({ ...p, [acc.email]: !p[acc.email] }))}
                          className="text-admin-muted hover:text-admin-foreground ml-1"
                          title={isShown ? 'Hide password' : 'Show password'}
                        >
                          {isShown ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setEditTarget(acc)} className="w-8 h-8 rounded-lg flex items-center justify-center text-admin-muted hover:text-admin-foreground hover:bg-white/5" title="Edit username & password"><Edit2 size={14} /></button>
                    {isSuperAdmin && (
                      <button onClick={() => handleDelete(acc.email)} className="w-8 h-8 rounded-lg flex items-center justify-center text-admin-muted hover:text-red-400" title="Delete account (Super Admin only)"><Trash2 size={14} /></button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'roles' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleRoles.map((role) => {
              const rc = ROLE_COLORS[role];
              const count = visibleAccounts.filter((a) => a.role === role).length;
              return (
                <div key={role} className="rounded-2xl border p-5" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Shield size={16} style={{ color: rc.color }} />
                      <span className="font-extrabold text-admin-foreground">{ROLE_LABELS[role]}</span>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: rc.bg, color: rc.color }}>{count} user{count !== 1 ? 's' : ''}</span>
                  </div>
                  <p className="text-xs text-admin-muted">{rc.desc}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editTarget !== undefined && (
        <UserModal account={editTarget} isSuperAdmin={isSuperAdmin} onClose={() => setEditTarget(undefined)} onSave={handleSave} />
      )}
    </AdminLayout>
  );
}
