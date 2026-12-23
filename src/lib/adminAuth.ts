'use client';

import { LocationId } from '@/lib/locations';

export type AdminRole =
  | 'SUPER_ADMIN' |'CENTRAL_OPS' |'RESTAURANT_MANAGER' |'ORDER_MANAGER' |'KITCHEN_STAFF' |'DELIVERY_MANAGER' |'FINANCE';

export interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
  roleLabel: string;
  locationId: LocationId | 'all';
}

export interface AdminAccount extends AdminSession {
  password: string;
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  CENTRAL_OPS: 'Central Operations Manager',
  RESTAURANT_MANAGER: 'Restaurant Manager',
  ORDER_MANAGER: 'Order Manager',
  KITCHEN_STAFF: 'Kitchen Staff',
  DELIVERY_MANAGER: 'Delivery Manager',
  FINANCE: 'Finance User',
};

// Initial accounts — change passwords after first sign-in. Move to a server-side auth provider for production.
export const ADMIN_ACCOUNTS: AdminAccount[] = [
  // Internal / Developer Team — Full control including Delete Order, Integrations & Delete Restaurant
  { email: 'admin@watanrestaurant.co.uk', password: 'WatanAdmin2026!', name: 'WATAN Super Admin', role: 'SUPER_ADMIN', roleLabel: ROLE_LABELS.SUPER_ADMIN, locationId: 'all' },
  // Client Main Admin — Manages Menu, Orders, Promos, Branches, App UI (cannot delete orders or edit secret keys)
  { email: 'watanadmin@watanrestaurant.co.uk', password: 'WatanClient2026!', name: 'Watan Admin (Client)', role: 'CENTRAL_OPS', roleLabel: 'Watan Admin', locationId: 'all' },
  { email: 'operations@watanrestaurant.co.uk', password: 'WatanOps2026!', name: 'Central Operations', role: 'CENTRAL_OPS', roleLabel: ROLE_LABELS.CENTRAL_OPS, locationId: 'all' },
  // Client Branch Managers — Scoped strictly to their assigned branch
  { email: 'southall@watanrestaurant.co.uk', password: 'Southall2026!', name: 'Watan Southall Manager', role: 'RESTAURANT_MANAGER', roleLabel: ROLE_LABELS.RESTAURANT_MANAGER, locationId: 'southall' },
  { email: 'ilford@watanrestaurant.co.uk', password: 'Ilford2026!', name: 'Watan Ilford Manager', role: 'RESTAURANT_MANAGER', roleLabel: ROLE_LABELS.RESTAURANT_MANAGER, locationId: 'ilford' },
  { email: 'tooting@watanrestaurant.co.uk', password: 'Tooting2026!', name: 'Watan Tooting Manager', role: 'RESTAURANT_MANAGER', roleLabel: ROLE_LABELS.RESTAURANT_MANAGER, locationId: 'tooting' },
  { email: 'woodgreen@watanrestaurant.co.uk', password: 'WoodGreen2026!', name: 'Watan Wood Green Manager', role: 'RESTAURANT_MANAGER', roleLabel: ROLE_LABELS.RESTAURANT_MANAGER, locationId: 'wood-green' },
  { email: 'kitchen.southall@watanrestaurant.co.uk', password: 'Kitchen2026!', name: 'Southall Kitchen', role: 'KITCHEN_STAFF', roleLabel: ROLE_LABELS.KITCHEN_STAFF, locationId: 'southall' },
  { email: 'finance@watanrestaurant.co.uk', password: 'Finance2026!', name: 'WATAN Finance', role: 'FINANCE', roleLabel: ROLE_LABELS.FINANCE, locationId: 'all' },
];

const SESSION_KEY = 'watan_admin_session_v1';
const SCOPE_KEY = 'watan_admin_scope_v1';
const ACCOUNTS_KEY = 'watan_admin_accounts_v1';

export function getManagedAccounts(): AdminAccount[] {
  if (typeof window === 'undefined') return ADMIN_ACCOUNTS;
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return ADMIN_ACCOUNTS;
    const parsed = JSON.parse(raw) as AdminAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : ADMIN_ACCOUNTS;
  } catch {
    return ADMIN_ACCOUNTS;
  }
}

export function saveManagedAccounts(accounts: AdminAccount[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function signIn(email: string, password: string): AdminSession | null {
  const acc = getManagedAccounts().find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
  );
  if (!acc) return null;
  const { password: _pw, ...session } = acc;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.localStorage.setItem(SCOPE_KEY, session.locationId);
  return session;
}

export function signOut(): void {
  window.localStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(SCOPE_KEY);
}

export function getSession(): AdminSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminSession) : null;
  } catch {
    return null;
  }
}

// Location the admin is currently viewing. Restaurant-level users are locked to their own location.
export function getActiveScope(session: AdminSession | null): LocationId | 'all' {
  if (!session) return 'all';
  if (session.locationId !== 'all') return session.locationId;
  const stored = typeof window !== 'undefined' ? window.localStorage.getItem(SCOPE_KEY) : null;
  return (stored as LocationId | 'all' | null) ?? 'all';
}

export function setActiveScope(session: AdminSession, scope: LocationId | 'all'): void {
  if (session.locationId !== 'all') return;
  window.localStorage.setItem(SCOPE_KEY, scope);
  window.dispatchEvent(new Event('watan-scope-updated'));
}
