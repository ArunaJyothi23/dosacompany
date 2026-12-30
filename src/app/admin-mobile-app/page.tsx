'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import {
  Smartphone,
  MapPin,
  Tag,
  Bell,
  Save,
  Plus,
  Trash2,
  UtensilsCrossed,
  Check,
  ToggleLeft,
  ToggleRight,
  Image as ImageIcon,
  FileText,
  Layers,
  RotateCcw,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  Phone,
  Mail,
  CreditCard,
  Eye,
  EyeOff,
} from 'lucide-react';
import { getSession, AdminSession } from '@/lib/adminAuth';
import { LOCATIONS, RestaurantLocation } from '@/lib/locations';
import {
  AppConfig,
  AppNotification,
  DEFAULT_APP_CONFIG,
  DEFAULT_PROMOS,
  FaqCategory,
  LegalSection,
  PageUiText,
  PromoCode,
  deleteLocationFromFirestore,
  deleteNotificationFromFirestore,
  deletePromoFromFirestore,
  saveAppConfigToFirestore,
  saveLocationToFirestore,
  saveNotificationToFirestore,
  savePromoToFirestore,
  subscribeAppConfig,
  subscribeLocations,
  subscribeNotifications,
  subscribePromos,
} from '@/lib/firestoreSync';

type TabId = 'onboarding' | 'pages' | 'banners' | 'branches' | 'promos' | 'legal' | 'notifications' | 'integrations';
type AuthPreviewScreen = 'welcome' | 'signin' | 'register' | 'otp';

const PAGE_LABELS: { id: string; label: string }[] = [
  { id: 'splash', label: '1. Splash' },
  { id: 'welcome', label: '2. Welcome' },
  { id: 'signin', label: '3. Sign In' },
  { id: 'register', label: '4. Register' },
  { id: 'otp', label: '5. OTP' },
  { id: 'locations', label: '6. Location Picker' },
  { id: 'menu', label: '7. Menu' },
  { id: 'customise', label: '8. Item Customise' },
  { id: 'cart', label: '9. Cart Modal' },
  { id: 'checkout', label: '10. Checkout' },
  { id: 'tracker', label: '11. Order Tracker' },
  { id: 'orders', label: '12. My Orders' },
  { id: 'profile', label: '13. Profile' },
  { id: 'editProfile', label: '14. Edit Profile' },
  { id: 'addresses', label: '15. Saved Addresses' },
  { id: 'notifications', label: '16. Notifications' },
  { id: 'helpCenter', label: '17. Help Center' },
  { id: 'faq', label: '18. FAQ' },
  { id: 'privacy', label: '19. Privacy Policy' },
  { id: 'terms', label: '20. Terms' },
  { id: 'drawer', label: '21. Side Drawer' },
];

const TEMPLATES = [
  { type: 'offer' as const, title: 'Weekend Feast — 10% Off', body: 'Use code WELCOME10 on orders £15+ across all 4 London branches.' },
  { type: 'info' as const, title: '100% Halal Charcoal Grill', body: 'Fresh Afghani Mix Grill & Karahi prepared daily 12:00 – midnight.' },
  { type: 'alert' as const, title: 'Late Night Orders Open', body: 'Delivery & Collection open until midnight tonight!' },
];

export default function AdminMobileAppPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [tab, setTab] = useState<TabId>('onboarding');
  const [selectedPageId, setSelectedPageId] = useState<string>('welcome');
  const [previewAuth, setPreviewAuth] = useState<AuthPreviewScreen>('welcome');
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingBranchId, setSavingBranchId] = useState<string | null>(null);

  const [locations, setLocations] = useState<RestaurantLocation[]>(LOCATIONS);
  const [promos, setPromos] = useState<PromoCode[]>(DEFAULT_PROMOS);
  const [appConfig, setAppConfigRaw] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Dual-slot Stripe Credentials state (server-only in secrets/stripe)
  type StripeSlotView = {
    enabled: boolean;
    publishableKey: string;
    secretKeyMasked: string;
    webhookSecretMasked: string;
    updatedAt: string | null;
  };
  const [stripeActiveMode, setStripeActiveMode] = useState<'test' | 'live'>('test');
  const [stripeSource, setStripeSource] = useState<'firestore' | 'env' | 'none'>('none');
  const [stripeTest, setStripeTest] = useState<StripeSlotView>({
    enabled: true,
    publishableKey: '',
    secretKeyMasked: '',
    webhookSecretMasked: '',
    updatedAt: null,
  });
  const [stripeLive, setStripeLive] = useState<StripeSlotView>({
    enabled: false,
    publishableKey: '',
    secretKeyMasked: '',
    webhookSecretMasked: '',
    updatedAt: null,
  });
  const [stripeTestSecretIn, setStripeTestSecretIn] = useState('');
  const [stripeTestWhIn, setStripeTestWhIn] = useState('');
  const [stripeLiveSecretIn, setStripeLiveSecretIn] = useState('');
  const [stripeLiveWhIn, setStripeLiveWhIn] = useState('');
  const [showStripeTestSecret, setShowStripeTestSecret] = useState(false);
  const [showStripeTestWh, setShowStripeTestWh] = useState(false);
  const [showStripeLiveSecret, setShowStripeLiveSecret] = useState(false);
  const [showStripeLiveWh, setShowStripeLiveWh] = useState(false);
  const [savingStripeSlot, setSavingStripeSlot] = useState<string | null>(null);

  // Prevent background polling from overwriting unsaved edits while typing
  const appDirtyRef = useRef(false);
  const dirtyBranchIdsRef = useRef<Set<string>>(new Set());
  const setAppConfig = (next: AppConfig | ((prev: AppConfig) => AppConfig)) => {
    appDirtyRef.current = true;
    setAppConfigRaw(next);
  };

  const [newPromo, setNewPromo] = useState<PromoCode>({
    code: '',
    type: 'percent',
    value: 10,
    minPence: 1500,
    active: true,
  });
  const [newNotif, setNewNotif] = useState({
    type: 'offer' as 'offer' | 'info' | 'alert',
    title: '',
    body: '',
    ctaLabel: 'Order Now',
    targetRoute: 'Menu',
    targetUserId: '',
  });
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [newBranch, setNewBranch] = useState({
    name: '',
    shortName: '',
    address: '',
    postcode: '',
    phone: '',
    email: '',
    postcodes: '',
    prepTimeMins: 25,
    deliveryTimeMins: 50,
    minDeliveryOrderPence: 1500,
    deliveryFeePence: 350,
    freeDeliveryThresholdPence: 4000,
  });

  const handleAddBranch = async () => {
    const rawName = newBranch.name.trim();
    if (!rawName) return;
    const slug = (newBranch.shortName.trim() || rawName.replace(/^watan\s+/i, ''))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) return;
    const loc: RestaurantLocation = {
      id: slug as RestaurantLocation['id'],
      name: rawName,
      shortName: newBranch.shortName.trim() || rawName.replace(/^Watan\s+/i, ''),
      address: newBranch.address.trim() || 'London, UK',
      postcode: newBranch.postcode.trim().toUpperCase() || 'SW1',
      phone: newBranch.phone.trim() || '',
      email: newBranch.email.trim() || `${slug}@watanrestaurant.co.uk`,
      collectionEnabled: true,
      deliveryEnabled: true,
      active: true,
      isClosedOverride: false,
      prepTimeMins: Number(newBranch.prepTimeMins) || 25,
      deliveryTimeMins: Number(newBranch.deliveryTimeMins) || 50,
      minDeliveryOrderPence: Number(newBranch.minDeliveryOrderPence) || 1500,
      deliveryFeePence: Number(newBranch.deliveryFeePence) || 350,
      freeDeliveryThresholdPence: Number(newBranch.freeDeliveryThresholdPence) || 4000,
      deliveryPostcodePrefixes: newBranch.postcodes
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      maxOrdersPerSlot: 6,
      hours: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => ({
        day,
        open: '12:00',
        close: '24:00',
        closed: false,
      })),
    };
    await saveLocationToFirestore(loc);
    setLocations((prev) => [...prev.filter((l) => l.id !== loc.id), loc]);
    setShowAddBranch(false);
    setNewBranch({
      name: '',
      shortName: '',
      address: '',
      postcode: '',
      phone: '',
      email: '',
      postcodes: '',
      prepTimeMins: 25,
      deliveryTimeMins: 50,
      minDeliveryOrderPence: 1500,
      deliveryFeePence: 350,
      freeDeliveryThresholdPence: 4000,
    });
    flash(`Added new restaurant "${loc.name}" — live in Firestore & mobile app!`);
  };

  const handleDeleteBranch = async (loc: RestaurantLocation) => {
    if (!isSuperAdmin) return;
    if (!confirm(`Delete restaurant "${loc.name}" (${loc.id}) from Firestore?`)) return;
    await deleteLocationFromFirestore(loc.id);
    setLocations((prev) => prev.filter((l) => l.id !== loc.id));
    flash(`Deleted "${loc.name}".`);
  };

  const isSuperAdmin = session?.role === 'SUPER_ADMIN';
  const canManageStripe = session?.role === 'SUPER_ADMIN' || session?.role === 'CENTRAL_OPS';

  const applyStripeResponse = (d: {
    activeMode?: 'test' | 'live';
    source?: 'firestore' | 'env' | 'none';
    test?: Partial<StripeSlotView>;
    live?: Partial<StripeSlotView>;
  }) => {
    setStripeActiveMode(d.activeMode === 'live' ? 'live' : 'test');
    if (d.source) setStripeSource(d.source);
    if (d.test) {
      setStripeTest({
        enabled: d.test.enabled !== false,
        publishableKey: d.test.publishableKey || '',
        secretKeyMasked: d.test.secretKeyMasked || '',
        webhookSecretMasked: d.test.webhookSecretMasked || '',
        updatedAt: d.test.updatedAt || null,
      });
    }
    if (d.live) {
      setStripeLive({
        enabled: Boolean(d.live.enabled),
        publishableKey: d.live.publishableKey || '',
        secretKeyMasked: d.live.secretKeyMasked || '',
        webhookSecretMasked: d.live.webhookSecretMasked || '',
        updatedAt: d.live.updatedAt || null,
      });
    }
  };

  const flash = (msg: string, isErr = false) => {
    setToastError(isErr);
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    const s = getSession();
    setSession(s);
    if (s?.role === 'SUPER_ADMIN' || s?.role === 'CENTRAL_OPS') {
      fetch('/api/admin/stripe-config')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) applyStripeResponse(d);
        })
        .catch(() => {});
    }
    const u1 = subscribeLocations((incoming) => {
      setLocations((prev) => {
        if (dirtyBranchIdsRef.current.size === 0) return incoming;
        const prevMap = new Map(prev.map((p) => [p.id, p]));
        return incoming.map((loc) =>
          dirtyBranchIdsRef.current.has(loc.id) && prevMap.has(loc.id)
            ? (prevMap.get(loc.id) as RestaurantLocation)
            : loc
        );
      });
    });
    const u2 = subscribePromos(setPromos);
    const u3 = subscribeAppConfig((cfg) => {
      if (appDirtyRef.current) return;
      setAppConfigRaw({ ...DEFAULT_APP_CONFIG, ...cfg });
    });
    const u4 = subscribeNotifications(setNotifications);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const handleStripeAction = async (payload: Record<string, unknown>, busyKey: string, okMsg: string) => {
    if (!canManageStripe || !session) return;
    setSavingStripeSlot(busyKey);
    try {
      const res = await fetch('/api/admin/stripe-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, role: session.role }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(data?.message || 'Stripe update failed.', true);
        return;
      }
      applyStripeResponse(data);
      if (payload.slot === 'test') {
        setStripeTestSecretIn('');
        setStripeTestWhIn('');
      }
      if (payload.slot === 'live') {
        setStripeLiveSecretIn('');
        setStripeLiveWhIn('');
      }
      flash(okMsg);
    } catch (err) {
      flash(`Stripe update failed: ${err instanceof Error ? err.message : 'Network error'}`, true);
    } finally {
      setSavingStripeSlot(null);
    }
  };

  const publishAppConfig = async () => {
    setSaving(true);
    try {
      await saveAppConfigToFirestore(appConfig);
      appDirtyRef.current = false;
      flash('Published live to Watan mobile app (config/app)!');
    } catch (err) {
      flash(`Publish failed: ${err instanceof Error ? err.message : 'Check server logs'}`, true);
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    if (!confirm('Reset form fields back to default Watan values? Click "Publish Live to App" to apply.')) return;
    setAppConfig(DEFAULT_APP_CONFIG);
    flash('Loaded defaults — click "Publish Live to App" to save.');
  };

  const updateLocField = (id: string, patch: Partial<RestaurantLocation>) => {
    dirtyBranchIdsRef.current.add(id);
    setLocations((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleSaveLocation = async (loc: RestaurantLocation) => {
    setSavingBranchId(loc.id);
    try {
      await saveLocationToFirestore(loc);
      dirtyBranchIdsRef.current.delete(loc.id);
      flash(`Saved "${loc.name}" — live on mobile!`);
    } catch (err) {
      flash(`Save failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    } finally {
      setSavingBranchId(null);
    }
  };

  const handleAddPromo = async () => {
    const code = newPromo.code.trim().toUpperCase();
    if (!code) {
      flash('Enter a promo code first.', true);
      return;
    }
    try {
      await savePromoToFirestore({ ...newPromo, code });
      setNewPromo({ code: '', type: 'percent', value: 10, minPence: 1500, active: true });
      flash(`Promo ${code} saved — live in Web & Mobile checkout!`);
    } catch (err) {
      flash(`Promo save failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    }
  };

  const handleTogglePromo = async (p: PromoCode) => {
    try {
      await savePromoToFirestore({ ...p, active: !p.active });
      flash(`${p.code} ${!p.active ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      flash(`Toggle failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    }
  };

  const handleDeletePromo = async (code: string) => {
    try {
      await deletePromoFromFirestore(code);
      flash(`Promo ${code} deleted.`);
    } catch (err) {
      flash(`Delete failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    }
  };

  const handlePublishNotif = async () => {
    if (!newNotif.title.trim() || !newNotif.body.trim()) {
      flash('Enter both title and message.', true);
      return;
    }
    try {
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        type: newNotif.type,
        title: newNotif.title.trim(),
        body: newNotif.body.trim(),
        ctaLabel: newNotif.ctaLabel.trim() || undefined,
        targetRoute: newNotif.targetRoute.trim() || undefined,
        targetUserId: newNotif.targetUserId.trim() || undefined,
        enabled: true,
        createdAt: new Date().toISOString(),
      };
      await saveNotificationToFirestore(notif);
      setNewNotif({ type: 'offer', title: '', body: '', ctaLabel: 'Order Now', targetRoute: 'Menu', targetUserId: '' });
      flash('Notification published live to mobile inbox!');
    } catch (err) {
      flash(`Publish failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    }
  };

  const handleDeleteNotif = async (id: string) => {
    try {
      await deleteNotificationFromFirestore(id);
      flash('Notification removed.');
    } catch (err) {
      flash(`Delete failed: ${err instanceof Error ? err.message : 'Unknown error'}`, true);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-xl border text-sm font-medium text-admin-foreground outline-none focus:border-primary';
  const inputStyle = { background: 'var(--admin-bg)', borderColor: 'var(--admin-border)' };

  const tabs: { id: TabId; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'onboarding', label: 'Onboarding & Auth', icon: <ImageIcon size={14} /> },
    { id: 'pages', label: 'All Pages UI', icon: <Layers size={14} /> },
    { id: 'banners', label: 'Banners & Support', icon: <Smartphone size={14} /> },
    { id: 'branches', label: 'Branches', icon: <MapPin size={14} /> },
    { id: 'promos', label: 'Promos', icon: <Tag size={14} /> },
    { id: 'legal', label: 'FAQs & Legal', icon: <FileText size={14} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={14} /> },
    { id: 'integrations', label: 'Integrations', icon: <KeyRound size={14} />, adminOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.adminOnly || canManageStripe);

  return (
    <AdminLayout activePage="mobile-app">
      <div className="p-5 xl:p-7 max-w-[1440px] mx-auto space-y-5">
        {/* ── Top Module Navigation Bar (AstroParihar style) ── */}
        <div
          className="rounded-2xl border p-3 flex flex-wrap items-center gap-2"
          style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}
        >
          <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-primary/15 text-primary mr-1">
            App Dynamic
          </span>
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                tab === t.id
                  ? 'bg-primary text-white border-transparent'
                  : 'text-admin-muted hover:text-admin-foreground hover:bg-white/5'
              }`}
              style={tab === t.id ? undefined : { borderColor: 'var(--admin-border)' }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
          <Link
            href="/admin-menu-management"
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border text-admin-foreground hover:bg-white/5"
            style={{ borderColor: 'var(--admin-border)' }}
          >
            <UtensilsCrossed size={13} className="text-primary" />
            Menu &amp; Dietary
          </Link>
        </div>

        {/* ── Action Header Bar ── */}
        <div
          className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}
        >
          <div>
            <h1 className="text-xl font-extrabold text-admin-foreground">
              WATAN App Dynamic Control Center
            </h1>
            <p className="text-xs text-admin-muted mt-0.5">
              Changes write directly to live Firestore <span className="font-mono text-primary">watan-restaurant</span> and update Android &amp; iOS instantly.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold text-admin-muted hover:text-admin-foreground hover:bg-white/5"
              style={{ borderColor: 'var(--admin-border)' }}
            >
              <RotateCcw size={13} /> Reset Defaults
            </button>
            <button
              onClick={publishAppConfig}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#0E0D0B] disabled:opacity-60"
              style={{ background: '#D4B275' }}
            >
              <Save size={14} /> {saving ? 'Publishing...' : 'Publish Live to App'}
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl text-sm font-bold border shadow-2xl flex items-center gap-2 ${
              toastError
                ? 'bg-[#2A1215] text-red-300 border-red-500/40'
                : 'bg-[#10241A] text-secondary border-secondary/40'
            }`}
          >
            <Check size={16} />
            {toast}
          </div>
        )}

        {/* ── Main 2-Column Split: Editor (Left) + Live Mobile Simulator (Right) ── */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
          {/* LEFT: ACTIVE MODULE EDITOR */}
          <div className="space-y-5 min-w-0">
            {tab === 'onboarding' && (
              <div className="rounded-2xl border p-5 space-y-5" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-extrabold text-admin-foreground">Logo, Welcome, Sign In, Register &amp; OTP</h2>
                  <div className="flex gap-1.5">
                    {(['welcome', 'signin', 'register', 'otp'] as AuthPreviewScreen[]).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPreviewAuth(s)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border ${
                          previewAuth === s ? 'bg-primary text-white border-transparent' : 'text-admin-muted border-admin-border'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-xs text-admin-muted font-bold">Brand Logo URL (blank = bundled Watan logo)</label>
                    <input className={inputCls} style={inputStyle} placeholder="https://.../watan-logo.png" value={appConfig.logoUrl || ''} onChange={(e) => setAppConfig({ ...appConfig, logoUrl: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Welcome Headline</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeHeadline || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeHeadline: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Headline Accent (Italic Gold)</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeHeadlineAccent || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeHeadlineAccent: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-admin-muted font-bold">Welcome Subtitle</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeSubtitle || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeSubtitle: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Explore Button</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeExploreBtn || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeExploreBtn: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Sign In Button</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeSignInBtn || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeSignInBtn: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-admin-muted font-bold">Create Account Link</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeCreateBtn || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeCreateBtn: e.target.value })} />
                  </div>
                  <div className="md:col-span-2 border-t pt-4" style={{ borderColor: 'var(--admin-border)' }}>
                    <label className="text-xs text-admin-muted font-bold">Signature Dish Hero Image URL</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeSignatureImage || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeSignatureImage: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Signature Dish Name</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeSignatureName || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeSignatureName: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Signature Subtext</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.welcomeSignatureSub || ''} onChange={(e) => setAppConfig({ ...appConfig, welcomeSignatureSub: e.target.value })} />
                  </div>

                  <div className="md:col-span-2 border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-3" style={{ borderColor: 'var(--admin-border)' }}>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Sign In Title</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.signInTitle || ''} onChange={(e) => setAppConfig({ ...appConfig, signInTitle: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Sign In Button</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.signInBtn || ''} onChange={(e) => setAppConfig({ ...appConfig, signInBtn: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-admin-muted font-bold">Sign In Subtitle</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.signInSubtitle || ''} onChange={(e) => setAppConfig({ ...appConfig, signInSubtitle: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Register Title</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.registerTitle || ''} onChange={(e) => setAppConfig({ ...appConfig, registerTitle: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Register Promo Pill</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.registerPromoPill || ''} onChange={(e) => setAppConfig({ ...appConfig, registerPromoPill: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">OTP Title</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.otpTitle || ''} onChange={(e) => setAppConfig({ ...appConfig, otpTitle: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">OTP Title Accent (Gold)</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.otpTitleAccent || ''} onChange={(e) => setAppConfig({ ...appConfig, otpTitleAccent: e.target.value })} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'pages' && (
              <div className="space-y-4">
                {/* Global Header & Footer Editor */}
                <div className="rounded-2xl border p-5 space-y-3" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <h2 className="font-extrabold text-admin-foreground text-sm">Global Header &amp; Footer / Bottom Tab Bar (`config/app.footerNav`)</h2>
                  <div>
                    <label className="text-[11px] text-admin-muted font-bold">Header Tagline</label>
                    <input
                      className={inputCls}
                      style={inputStyle}
                      value={appConfig.footerNav?.headerTagline ?? DEFAULT_APP_CONFIG.footerNav?.headerTagline ?? ''}
                      onChange={(e) =>
                        setAppConfig({
                          ...appConfig,
                          footerNav: { ...(DEFAULT_APP_CONFIG.footerNav!), ...(appConfig.footerNav || {}), headerTagline: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['tabMenu', 'tabBranch', 'tabOrders', 'tabProfile'] as const).map((k) => (
                      <div key={k}>
                        <label className="text-[11px] text-admin-muted font-bold capitalize">{k.replace('tab', '')} Tab</label>
                        <input
                          className={inputCls}
                          style={inputStyle}
                          value={appConfig.footerNav?.[k] ?? DEFAULT_APP_CONFIG.footerNav?.[k] ?? ''}
                          onChange={(e) =>
                            setAppConfig({
                              ...appConfig,
                              footerNav: { ...(DEFAULT_APP_CONFIG.footerNav!), ...(appConfig.footerNav || {}), [k]: e.target.value },
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-admin-muted font-bold">Drawer Footer Brand</label>
                      <input
                        className={inputCls}
                        style={inputStyle}
                        value={appConfig.footerNav?.drawerBrand ?? DEFAULT_APP_CONFIG.footerNav?.drawerBrand ?? ''}
                        onChange={(e) =>
                          setAppConfig({
                            ...appConfig,
                            footerNav: { ...(DEFAULT_APP_CONFIG.footerNav!), ...(appConfig.footerNav || {}), drawerBrand: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-admin-muted font-bold">Drawer Footer Version</label>
                      <input
                        className={inputCls}
                        style={inputStyle}
                        value={appConfig.footerNav?.drawerVersion ?? DEFAULT_APP_CONFIG.footerNav?.drawerVersion ?? ''}
                        onChange={(e) =>
                          setAppConfig({
                            ...appConfig,
                            footerNav: { ...(DEFAULT_APP_CONFIG.footerNav!), ...(appConfig.footerNav || {}), drawerVersion: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Individual Page UI Selector & Editor */}
                <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <div className="flex flex-wrap gap-1.5">
                    {PAGE_LABELS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPageId(p.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          selectedPageId === p.id
                            ? 'bg-primary text-white border-transparent'
                            : 'text-admin-muted border-admin-border hover:text-admin-foreground'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  {(() => {
                    const fallback: PageUiText = DEFAULT_APP_CONFIG.pages?.[selectedPageId] || {
                      headerTitle: '',
                      headerSubtitle: '',
                      primaryCta: '',
                      secondaryCta: '',
                      footerText: '',
                    };
                    const cur: PageUiText = { ...fallback, ...(appConfig.pages?.[selectedPageId] || {}) };
                    const setPage = (patch: Partial<PageUiText>) => {
                      const nextPage = { ...cur, ...patch };
                      const mirrored: Partial<AppConfig> = {};
                      if (selectedPageId === 'welcome') {
                        if (patch.headerTitle !== undefined) {
                          mirrored.welcomeHeadline = patch.headerTitle;
                          mirrored.welcomeHeadlineAccent = '';
                        }
                        if (patch.headerSubtitle !== undefined) mirrored.welcomeSubtitle = patch.headerSubtitle;
                        if (patch.primaryCta !== undefined) mirrored.welcomeExploreBtn = patch.primaryCta;
                        if (patch.secondaryCta !== undefined) mirrored.welcomeSignInBtn = patch.secondaryCta;
                      } else if (selectedPageId === 'signin') {
                        if (patch.headerTitle !== undefined) mirrored.signInTitle = patch.headerTitle;
                        if (patch.headerSubtitle !== undefined) mirrored.signInSubtitle = patch.headerSubtitle;
                        if (patch.primaryCta !== undefined) mirrored.signInBtn = patch.primaryCta;
                      } else if (selectedPageId === 'register') {
                        if (patch.headerTitle !== undefined) mirrored.registerTitle = patch.headerTitle;
                        if (patch.headerSubtitle !== undefined) mirrored.registerPromoPill = patch.headerSubtitle;
                      } else if (selectedPageId === 'otp') {
                        if (patch.headerTitle !== undefined) {
                          mirrored.otpTitle = patch.headerTitle;
                          mirrored.otpTitleAccent = '';
                        }
                      }
                      setAppConfig({
                        ...appConfig,
                        ...mirrored,
                        pages: { ...(DEFAULT_APP_CONFIG.pages || {}), ...(appConfig.pages || {}), [selectedPageId]: nextPage },
                      });
                    };
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-admin-muted font-bold">Page Header Title</label>
                          <input className={inputCls} style={inputStyle} value={cur.headerTitle} onChange={(e) => setPage({ headerTitle: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs text-admin-muted font-bold">Page Header Subtitle</label>
                          <input className={inputCls} style={inputStyle} value={cur.headerSubtitle} onChange={(e) => setPage({ headerSubtitle: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs text-admin-muted font-bold">Primary Button Text</label>
                          <input className={inputCls} style={inputStyle} value={cur.primaryCta} onChange={(e) => setPage({ primaryCta: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs text-admin-muted font-bold">Secondary Button / Link</label>
                          <input className={inputCls} style={inputStyle} value={cur.secondaryCta} onChange={(e) => setPage({ secondaryCta: e.target.value })} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-xs text-admin-muted font-bold">Footer Text</label>
                          <input className={inputCls} style={inputStyle} value={cur.footerText} onChange={(e) => setPage({ footerText: e.target.value })} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-xs text-admin-muted font-bold">Optional Header / Banner Image URL</label>
                          <input className={inputCls} style={inputStyle} placeholder="https://..." value={cur.imageUrl || ''} onChange={(e) => setPage({ imageUrl: e.target.value })} />
                        </div>

                        {/* Contextual live editors matching the right-side simulator */}
                        {(selectedPageId === 'locations' || selectedPageId === 'splash') && (
                          <div className="md:col-span-2 border-t pt-4 mt-1 space-y-3" style={{ borderColor: 'var(--admin-border)' }}>
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-extrabold uppercase tracking-wide text-primary">
                                Restaurants shown on this screen ({locations.length})
                              </h3>
                              <button
                                onClick={() => setTab('branches')}
                                className="text-[11px] font-bold text-primary hover:underline"
                              >
                                + Add / Full Branch Settings →
                              </button>
                            </div>
                            <div className="space-y-2.5">
                              {locations.map((loc) => {
                                const isActive = loc.active !== false;
                                return (
                                  <div key={loc.id} className="rounded-xl border p-3 space-y-2" style={{ background: 'var(--admin-bg)', borderColor: isActive ? 'var(--admin-border)' : '#EF444466' }}>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-admin-foreground">{loc.name} <span className="text-[10px] text-admin-muted font-mono">({loc.id})</span></span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          onClick={async () => {
                                            const next = { ...loc, active: !isActive };
                                            updateLocField(loc.id, { active: !isActive });
                                            await saveLocationToFirestore(next);
                                            flash(`${loc.name} ${next.active ? 'enabled' : 'disabled'}!`);
                                          }}
                                          className="flex items-center gap-1 text-[11px] font-bold text-admin-foreground"
                                        >
                                          {isActive ? <ToggleRight size={18} className="text-secondary" /> : <ToggleLeft size={18} className="text-red-400" />}
                                          {isActive ? 'Enabled' : 'Disabled'}
                                        </button>
                                        <button
                                          onClick={async () => {
                                            const next = { ...loc, isClosedOverride: !loc.isClosedOverride };
                                            updateLocField(loc.id, { isClosedOverride: !loc.isClosedOverride });
                                            await saveLocationToFirestore(next);
                                            flash(`${loc.name} ${next.isClosedOverride ? 'paused' : 're-opened'}!`);
                                          }}
                                          className="flex items-center gap-1 text-[11px] font-bold text-admin-foreground"
                                        >
                                          {loc.isClosedOverride ? <ToggleRight size={18} className="text-amber-400" /> : <ToggleLeft size={18} className="text-admin-muted" />}
                                          Pause
                                        </button>
                                        <button
                                          onClick={() => handleSaveLocation(loc)}
                                          disabled={savingBranchId === loc.id}
                                          className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold disabled:opacity-60"
                                        >
                                          {savingBranchId === loc.id ? 'Saving...' : 'Save'}
                                        </button>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <input className={inputCls} style={inputStyle} placeholder="Name" value={loc.name} onChange={(e) => updateLocField(loc.id, { name: e.target.value })} />
                                      <input className={inputCls} style={inputStyle} placeholder="Address" value={loc.address} onChange={(e) => updateLocField(loc.id, { address: e.target.value })} />
                                      <input className={inputCls} style={inputStyle} placeholder="Postcode" value={loc.postcode} onChange={(e) => updateLocField(loc.id, { postcode: e.target.value })} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {selectedPageId === 'menu' && (
                          <div className="md:col-span-2 border-t pt-4 mt-1 space-y-3" style={{ borderColor: 'var(--admin-border)' }}>
                            <div className="flex items-center justify-between">
                              <h3 className="text-xs font-extrabold uppercase tracking-wide text-primary">
                                Menu Promo Banner (Live in Simulator)
                              </h3>
                              <Link href="/admin-menu-management" className="text-[11px] font-bold text-primary hover:underline">
                                Edit All 108 Dishes &amp; Prices →
                              </Link>
                            </div>
                            <input
                              className={inputCls}
                              style={inputStyle}
                              placeholder="Promo Banner Title"
                              value={appConfig.promoBannerTitle}
                              onChange={(e) => setAppConfig({ ...appConfig, promoBannerTitle: e.target.value })}
                            />
                            <input
                              className={inputCls}
                              style={inputStyle}
                              placeholder="Promo Banner Subtitle"
                              value={appConfig.promoBannerSub}
                              onChange={(e) => setAppConfig({ ...appConfig, promoBannerSub: e.target.value })}
                            />
                          </div>
                        )}

                        {selectedPageId === 'profile' && (
                          <div className="md:col-span-2 border-t pt-4 mt-1 grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ borderColor: 'var(--admin-border)' }}>
                            <div>
                              <label className="text-xs text-admin-muted font-bold">Referral Code</label>
                              <input className={inputCls} style={inputStyle} value={appConfig.referralCode} onChange={(e) => setAppConfig({ ...appConfig, referralCode: e.target.value })} />
                            </div>
                            <div>
                              <label className="text-xs text-admin-muted font-bold">Referral Headline</label>
                              <input className={inputCls} style={inputStyle} value={appConfig.referralHeadline} onChange={(e) => setAppConfig({ ...appConfig, referralHeadline: e.target.value })} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {tab === 'banners' && (
              <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                <h2 className="font-extrabold text-admin-foreground">Home Banners, Referral &amp; Support</h2>
                <div>
                  <label className="text-xs text-admin-muted font-bold">Promo Banner Title</label>
                  <input className={inputCls} style={inputStyle} value={appConfig.promoBannerTitle} onChange={(e) => setAppConfig({ ...appConfig, promoBannerTitle: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs text-admin-muted font-bold">Promo Banner Subtitle</label>
                  <input className={inputCls} style={inputStyle} value={appConfig.promoBannerSub} onChange={(e) => setAppConfig({ ...appConfig, promoBannerSub: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Referral Code</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.referralCode} onChange={(e) => setAppConfig({ ...appConfig, referralCode: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">App Version</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.appVersion} onChange={(e) => setAppConfig({ ...appConfig, appVersion: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-admin-muted font-bold">Referral Headline</label>
                  <input className={inputCls} style={inputStyle} value={appConfig.referralHeadline} onChange={(e) => setAppConfig({ ...appConfig, referralHeadline: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3 border-t pt-4" style={{ borderColor: 'var(--admin-border)' }}>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Support Phone</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.supportPhone} onChange={(e) => setAppConfig({ ...appConfig, supportPhone: e.target.value, supportPhoneHref: `tel:${e.target.value.replace(/\s+/g, '')}` })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">WhatsApp Number</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.whatsappNumber} onChange={(e) => setAppConfig({ ...appConfig, whatsappNumber: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-admin-muted font-bold">Support Email</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.supportEmail} onChange={(e) => setAppConfig({ ...appConfig, supportEmail: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Weekday Hours</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.supportHoursWeekday} onChange={(e) => setAppConfig({ ...appConfig, supportHoursWeekday: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-admin-muted font-bold">Weekend Hours</label>
                    <input className={inputCls} style={inputStyle} value={appConfig.supportHoursWeekend} onChange={(e) => setAppConfig({ ...appConfig, supportHoursWeekend: e.target.value })} />
                  </div>
                </div>
              </div>
            )}

            {tab === 'branches' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-admin-muted font-semibold">
                    {locations.length} restaurants ({locations.filter((l) => l.active !== false).length} enabled)
                  </p>
                  <button
                    onClick={() => setShowAddBranch((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold"
                  >
                    <Plus size={14} /> {showAddBranch ? 'Cancel' : 'Add New Restaurant'}
                  </button>
                </div>

                {showAddBranch && (
                  <div className="rounded-2xl border p-4 space-y-3" style={{ background: 'var(--admin-card)', borderColor: '#D4B275' }}>
                    <h3 className="font-extrabold text-admin-foreground text-sm">Add New Restaurant Branch</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] text-admin-muted font-bold">Branch Name *</label>
                        <input className={inputCls} style={inputStyle} placeholder="Watan Wembley" value={newBranch.name} onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-[11px] text-admin-muted font-bold">Short Name</label>
                        <input className={inputCls} style={inputStyle} placeholder="Wembley" value={newBranch.shortName} onChange={(e) => setNewBranch({ ...newBranch, shortName: e.target.value })} />
                      </div>
                      <div className="col-span-2">
                        <label className="text-[11px] text-admin-muted font-bold">Address</label>
                        <input className={inputCls} style={inputStyle} placeholder="123 High Road, Wembley" value={newBranch.address} onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-[11px] text-admin-muted font-bold">Postcode</label>
                        <input className={inputCls} style={inputStyle} placeholder="HA9 7AA" value={newBranch.postcode} onChange={(e) => setNewBranch({ ...newBranch, postcode: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-[11px] text-admin-muted font-bold">Phone</label>
                        <input className={inputCls} style={inputStyle} placeholder="+44 20 8000 0000" value={newBranch.phone} onChange={(e) => setNewBranch({ ...newBranch, phone: e.target.value })} />
                      </div>
                      <div className="col-span-2">
                        <label className="text-[11px] text-admin-muted font-bold">Delivery Postcodes (comma-separated)</label>
                        <input className={inputCls} style={inputStyle} placeholder="HA9, HA0, NW10" value={newBranch.postcodes} onChange={(e) => setNewBranch({ ...newBranch, postcodes: e.target.value })} />
                      </div>
                    </div>
                    <button onClick={handleAddBranch} disabled={!newBranch.name.trim()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#0E0D0B] disabled:opacity-50" style={{ background: '#D4B275' }}>
                      <Save size={13} /> Save New Restaurant
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations.map((loc) => {
                    const isActive = loc.active !== false;
                    return (
                      <div
                        key={loc.id}
                        className={`rounded-2xl border p-4 space-y-3 ${!isActive ? 'opacity-65' : ''}`}
                        style={{ background: 'var(--admin-card)', borderColor: isActive ? 'var(--admin-border)' : '#EF444466' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-extrabold text-admin-foreground text-sm">{loc.name}</h3>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-secondary/20 text-secondary' : 'bg-red-500/20 text-red-400'}`}>
                                {isActive ? (loc.isClosedOverride ? 'Paused' : 'Enabled') : 'Disabled'}
                              </span>
                            </div>
                            <p className="text-[11px] text-admin-muted font-mono">locations/{loc.id}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => handleSaveLocation(loc)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold">
                              <Save size={12} /> Save
                            </button>
                            {isSuperAdmin && (
                              <button onClick={() => handleDeleteBranch(loc)} className="p-1.5 rounded-xl text-red-400 hover:bg-red-500/10" title="Delete restaurant">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Name</label>
                            <input className={inputCls} style={inputStyle} value={loc.name} onChange={(e) => updateLocField(loc.id, { name: e.target.value })} />
                          </div>
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Postcode</label>
                            <input className={inputCls} style={inputStyle} value={loc.postcode} onChange={(e) => updateLocField(loc.id, { postcode: e.target.value })} />
                          </div>
                          <div className="col-span-2">
                            <label className="text-[11px] text-admin-muted font-bold">Address</label>
                            <input className={inputCls} style={inputStyle} value={loc.address} onChange={(e) => updateLocField(loc.id, { address: e.target.value })} />
                          </div>
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Phone</label>
                            <input className={inputCls} style={inputStyle} value={loc.phone} onChange={(e) => updateLocField(loc.id, { phone: e.target.value })} />
                          </div>
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Prep (min)</label>
                            <input type="number" className={inputCls} style={inputStyle} value={loc.prepTimeMins} onChange={(e) => updateLocField(loc.id, { prepTimeMins: Number(e.target.value) || 0 })} />
                          </div>
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Min Order (p)</label>
                            <input type="number" className={inputCls} style={inputStyle} value={loc.minDeliveryOrderPence} onChange={(e) => updateLocField(loc.id, { minDeliveryOrderPence: Number(e.target.value) || 0 })} />
                          </div>
                          <div>
                            <label className="text-[11px] text-admin-muted font-bold">Fee (p)</label>
                            <input type="number" className={inputCls} style={inputStyle} value={loc.deliveryFeePence} onChange={(e) => updateLocField(loc.id, { deliveryFeePence: Number(e.target.value) || 0 })} />
                          </div>
                          <div className="col-span-2">
                            <label className="text-[11px] text-admin-muted font-bold">Postcodes</label>
                            <input className={inputCls} style={inputStyle} value={(loc.deliveryPostcodePrefixes || []).join(', ')} onChange={(e) => updateLocField(loc.id, { deliveryPostcodePrefixes: e.target.value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) })} />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-4 pt-1">
                          <button
                            onClick={async () => {
                              const next = { ...loc, active: !isActive };
                              updateLocField(loc.id, { active: !isActive });
                              await saveLocationToFirestore(next);
                              flash(`${loc.name} ${next.active ? 'enabled' : 'disabled'} — live on mobile!`);
                            }}
                            className="flex items-center gap-1.5 text-xs font-bold text-admin-foreground"
                          >
                            {isActive ? <ToggleRight size={20} className="text-secondary" /> : <ToggleLeft size={20} className="text-red-400" />} Enabled
                          </button>
                          <button
                            onClick={async () => {
                              const next = { ...loc, isClosedOverride: !loc.isClosedOverride };
                              updateLocField(loc.id, { isClosedOverride: !loc.isClosedOverride });
                              await saveLocationToFirestore(next);
                              flash(`${loc.name} ${next.isClosedOverride ? 'paused (closed)' : 're-opened'} — live!`);
                            }}
                            className="flex items-center gap-1.5 text-xs font-bold text-admin-foreground"
                          >
                            {loc.isClosedOverride ? <ToggleRight size={20} className="text-amber-400" /> : <ToggleLeft size={20} className="text-admin-muted" />} Pause Orders
                          </button>
                          <button onClick={() => updateLocField(loc.id, { collectionEnabled: !loc.collectionEnabled })} className="flex items-center gap-1.5 text-xs font-bold text-admin-foreground">
                            {loc.collectionEnabled ? <ToggleRight size={20} className="text-secondary" /> : <ToggleLeft size={20} className="text-admin-muted" />} Collection
                          </button>
                          <button onClick={() => updateLocField(loc.id, { deliveryEnabled: !loc.deliveryEnabled })} className="flex items-center gap-1.5 text-xs font-bold text-admin-foreground">
                            {loc.deliveryEnabled ? <ToggleRight size={20} className="text-secondary" /> : <ToggleLeft size={20} className="text-admin-muted" />} Delivery
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'promos' && (
              <div className="space-y-4">
                <div className="rounded-2xl border p-5" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <h2 className="font-extrabold text-admin-foreground mb-3">Add / Update Promo Code</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Code</label>
                      <input className={`${inputCls} uppercase`} style={inputStyle} placeholder="EID15" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Type</label>
                      <select className={inputCls} style={inputStyle} value={newPromo.type} onChange={(e) => setNewPromo({ ...newPromo, type: e.target.value as 'percent' | 'fixed' })}>
                        <option value="percent">Percent (%)</option>
                        <option value="fixed">Fixed (pence)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Value</label>
                      <input type="number" className={inputCls} style={inputStyle} value={newPromo.value} onChange={(e) => setNewPromo({ ...newPromo, value: Number(e.target.value) || 0 })} />
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Min (pence)</label>
                      <input type="number" className={inputCls} style={inputStyle} value={newPromo.minPence} onChange={(e) => setNewPromo({ ...newPromo, minPence: Number(e.target.value) || 0 })} />
                    </div>
                    <button onClick={handleAddPromo} className="inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-primary text-white text-sm font-bold">
                      <Plus size={15} /> Save
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {promos.map((p) => (
                    <div key={p.code} className="rounded-2xl border p-4 flex items-center justify-between" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                      <div>
                        <p className="font-extrabold text-admin-foreground font-mono">{p.code}</p>
                        <p className="text-xs text-admin-muted">
                          {p.type === 'percent' ? `${p.value}% off` : `£${(p.value / 100).toFixed(2)} off`} · min £{(p.minPence / 100).toFixed(2)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleTogglePromo(p)}>
                          {p.active ? <ToggleRight size={22} className="text-secondary" /> : <ToggleLeft size={22} className="text-admin-muted" />}
                        </button>
                        {isSuperAdmin && (
                          <button onClick={() => handleDeletePromo(p.code)} className="text-red-400 hover:text-red-300" title="Delete promo (Super Admin only)">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'legal' && (
              <div className="space-y-5">
                {([
                  { key: 'privacy', label: 'Privacy Policy', updatedKey: 'privacyUpdated' as const, sectionsKey: 'privacySections' as const },
                  { key: 'terms', label: 'Terms & Conditions', updatedKey: 'termsUpdated' as const, sectionsKey: 'termsSections' as const },
                ]).map((docDef) => {
                  const sections: LegalSection[] = appConfig[docDef.sectionsKey] || [];
                  const updateSec = (idx: number, patch: Partial<LegalSection>) =>
                    setAppConfig({ ...appConfig, [docDef.sectionsKey]: sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)) });
                  const addSec = () =>
                    setAppConfig({ ...appConfig, [docDef.sectionsKey]: [...sections, { title: `${sections.length + 1}. New Section`, body: '' }] });
                  const delSec = (idx: number) =>
                    setAppConfig({ ...appConfig, [docDef.sectionsKey]: sections.filter((_, i) => i !== idx) });
                  return (
                    <div key={docDef.key} className="rounded-2xl border p-5 space-y-3" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                      <div className="flex items-center justify-between">
                        <h3 className="font-extrabold text-admin-foreground">{docDef.label}</h3>
                        <button onClick={addSec} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold text-admin-foreground" style={{ borderColor: 'var(--admin-border)' }}>
                          <Plus size={12} /> Add Section
                        </button>
                      </div>
                      <input className={inputCls} style={inputStyle} placeholder="Last updated..." value={appConfig[docDef.updatedKey] || ''} onChange={(e) => setAppConfig({ ...appConfig, [docDef.updatedKey]: e.target.value })} />
                      {sections.map((sec, idx) => (
                        <div key={idx} className="p-3 rounded-xl border space-y-2" style={{ borderColor: 'var(--admin-border)', background: 'var(--admin-bg)' }}>
                          <div className="flex items-center gap-2">
                            <input className={inputCls} style={inputStyle} value={sec.title} onChange={(e) => updateSec(idx, { title: e.target.value })} />
                            {isSuperAdmin && (
                              <button onClick={() => delSec(idx)} className="text-red-400 p-1.5" title="Delete section (Super Admin only)"><Trash2 size={14} /></button>
                            )}
                          </div>
                          <textarea className={inputCls} style={inputStyle} rows={2} value={sec.body} onChange={(e) => updateSec(idx, { body: e.target.value })} />
                        </div>
                      ))}
                    </div>
                  );
                })}

                {/* FAQs Editor */}
                <div className="rounded-2xl border p-5 space-y-3" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-admin-foreground">FAQs (Help Center)</h3>
                    <button
                      onClick={() =>
                        setAppConfig({
                          ...appConfig,
                          faqs: [...(appConfig.faqs || []), { id: `faq-${Date.now()}`, category: 'New Category', items: [{ q: 'Question?', a: 'Answer.' }] }],
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold text-admin-foreground"
                      style={{ borderColor: 'var(--admin-border)' }}
                    >
                      <Plus size={12} /> Add Category
                    </button>
                  </div>
                  {(appConfig.faqs || []).map((cat: FaqCategory, ci: number) => (
                    <div key={cat.id} className="p-3 rounded-xl border space-y-2" style={{ borderColor: 'var(--admin-border)', background: 'var(--admin-bg)' }}>
                      <div className="flex items-center gap-2">
                        <input
                          className={inputCls}
                          style={inputStyle}
                          value={cat.category}
                          onChange={(e) =>
                            setAppConfig({
                              ...appConfig,
                              faqs: appConfig.faqs.map((c, i) => (i === ci ? { ...c, category: e.target.value } : c)),
                            })
                          }
                        />
                        <button
                          onClick={() =>
                            setAppConfig({
                              ...appConfig,
                              faqs: appConfig.faqs.map((c, i) => (i === ci ? { ...c, items: [...c.items, { q: '', a: '' }] } : c)),
                            })
                          }
                          className="text-xs font-bold text-primary px-2 whitespace-nowrap"
                        >
                          + Q&amp;A
                        </button>
                        {isSuperAdmin && (
                          <button
                            onClick={() => setAppConfig({ ...appConfig, faqs: appConfig.faqs.filter((_, i) => i !== ci) })}
                            className="text-red-400 p-1.5"
                            title="Delete FAQ category (Super Admin only)"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      {cat.items.map((qa, qi) => (
                        <div key={qi} className="pl-3 border-l space-y-1.5" style={{ borderColor: 'var(--admin-border)' }}>
                          <input
                            className={inputCls}
                            style={inputStyle}
                            placeholder="Question"
                            value={qa.q}
                            onChange={(e) =>
                              setAppConfig({
                                ...appConfig,
                                faqs: appConfig.faqs.map((c, i) =>
                                  i === ci ? { ...c, items: c.items.map((x, j) => (j === qi ? { ...x, q: e.target.value } : x)) } : c
                                ),
                              })
                            }
                          />
                          <textarea
                            className={inputCls}
                            style={inputStyle}
                            rows={2}
                            placeholder="Answer"
                            value={qa.a}
                            onChange={(e) =>
                              setAppConfig({
                                ...appConfig,
                                faqs: appConfig.faqs.map((c, i) =>
                                  i === ci ? { ...c, items: c.items.map((x, j) => (j === qi ? { ...x, a: e.target.value } : x)) } : c
                                ),
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'notifications' && (
              <div className="space-y-4">
                <div className="rounded-2xl border p-5 space-y-3" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <h2 className="font-extrabold text-admin-foreground">Broadcast Push / Inbox Composer</h2>
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.title}
                        onClick={() => setNewNotif({ ...newNotif, ...tpl })}
                        className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold text-admin-muted hover:text-admin-foreground"
                        style={{ borderColor: 'var(--admin-border)' }}
                      >
                        Template: {tpl.title}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {(['offer', 'info', 'alert'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setNewNotif({ ...newNotif, type: t })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border ${
                          newNotif.type === t ? 'bg-primary text-white border-transparent' : 'text-admin-muted border-admin-border'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <input className={inputCls} style={inputStyle} placeholder="Notification title" value={newNotif.title} onChange={(e) => setNewNotif({ ...newNotif, title: e.target.value })} />
                  <textarea className={inputCls} style={inputStyle} rows={3} placeholder="Message shown in mobile app..." value={newNotif.body} onChange={(e) => setNewNotif({ ...newNotif, body: e.target.value })} />
                  <div className="grid grid-cols-3 gap-2">
                    <input className={inputCls} style={inputStyle} placeholder="CTA label (Order Now)" value={newNotif.ctaLabel} onChange={(e) => setNewNotif({ ...newNotif, ctaLabel: e.target.value })} />
                    <input className={inputCls} style={inputStyle} placeholder="Target route (Menu)" value={newNotif.targetRoute} onChange={(e) => setNewNotif({ ...newNotif, targetRoute: e.target.value })} />
                    <input className={inputCls} style={inputStyle} placeholder="Target UID (optional)" value={newNotif.targetUserId} onChange={(e) => setNewNotif({ ...newNotif, targetUserId: e.target.value })} />
                  </div>
                  <button onClick={handlePublishNotif} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold">
                    <Bell size={15} /> Publish Notification
                  </button>
                </div>
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div key={n.id} className="rounded-2xl border p-4 flex items-start justify-between gap-3" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                      <div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-primary/15 text-primary">{n.type}</span>
                        <p className="font-bold text-admin-foreground mt-1 text-sm">{n.title}</p>
                        <p className="text-xs text-admin-muted mt-0.5">{n.body}</p>
                      </div>
                      {isSuperAdmin && (
                        <button onClick={() => handleDeleteNotif(n.id)} className="text-red-400 hover:text-red-300" title="Delete notification (Super Admin only)">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'integrations' && canManageStripe && (
              <div className="space-y-4">
                <div className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-2" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                  <div className="flex items-center gap-2">
                    <CreditCard size={18} className="text-primary" />
                    <div>
                      <h2 className="font-extrabold text-admin-foreground text-sm">Stripe Payment Keys — Independent Test &amp; Live Slots</h2>
                      <p className="text-[11px] text-admin-muted">
                        Store Test and Live keys separately. Both Super Admin &amp; Watan Admin can edit keys; only <strong>Super Admin</strong> can enable/disable a slot.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                        stripeActiveMode === 'live'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      Active: {stripeActiveMode.toUpperCase()}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-1 rounded-full border border-admin-border text-admin-muted">
                      Source: {stripeSource === 'firestore' ? 'Admin Panel' : stripeSource === 'env' ? 'Vercel .env' : 'Not set'}
                    </span>
                  </div>
                </div>

                {(['test', 'live'] as const).map((slot) => {
                  const isLive = slot === 'live';
                  const view = isLive ? stripeLive : stripeTest;
                  const setView = isLive ? setStripeLive : setStripeTest;
                  const secIn = isLive ? stripeLiveSecretIn : stripeTestSecretIn;
                  const setSecIn = isLive ? setStripeLiveSecretIn : setStripeTestSecretIn;
                  const whIn = isLive ? stripeLiveWhIn : stripeTestWhIn;
                  const setWhIn = isLive ? setStripeLiveWhIn : setStripeTestWhIn;
                  const showSec = isLive ? showStripeLiveSecret : showStripeTestSecret;
                  const setShowSec = isLive ? setShowStripeLiveSecret : setShowStripeTestSecret;
                  const showWh = isLive ? showStripeLiveWh : showStripeTestWh;
                  const setShowWh = isLive ? setShowStripeLiveWh : setShowStripeTestWh;
                  const isActive = stripeActiveMode === slot;

                  return (
                    <div
                      key={slot}
                      className={`rounded-2xl border p-5 space-y-3 ${!view.enabled ? 'opacity-70' : ''}`}
                      style={{
                        background: 'var(--admin-card)',
                        borderColor: isActive ? (isLive ? 'rgba(16,185,129,0.5)' : 'rgba(245,158,11,0.5)') : 'var(--admin-border)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-admin-foreground text-sm">
                            {isLive ? 'Live Keys (Production)' : 'Test Keys (Sandbox)'}
                          </h3>
                          {isActive && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                              ACTIVE
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              view.enabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                            }`}
                          >
                            {view.enabled ? 'ENABLED' : 'DISABLED'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {!isActive && view.enabled && (
                            <button
                              type="button"
                              disabled={savingStripeSlot === `mode-${slot}`}
                              onClick={() =>
                                handleStripeAction(
                                  { action: 'setActiveMode', activeMode: slot },
                                  `mode-${slot}`,
                                  `Switched active Stripe mode to ${slot.toUpperCase()}!`
                                )
                              }
                              className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-primary/40 text-primary hover:bg-primary/10"
                            >
                              Use {isLive ? 'Live' : 'Test'} Mode
                            </button>
                          )}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              disabled={savingStripeSlot === `toggle-${slot}`}
                              onClick={() =>
                                handleStripeAction(
                                  { action: 'toggleEnabled', slot, enabled: !view.enabled },
                                  `toggle-${slot}`,
                                  `${slot.toUpperCase()} keys ${!view.enabled ? 'enabled' : 'disabled'}!`
                                )
                              }
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border ${
                                view.enabled
                                  ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                                  : 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
                              }`}
                            >
                              {view.enabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                              {view.enabled ? 'Disable' : 'Enable'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-admin-muted font-bold">
                          Publishable Key ({isLive ? 'pk_live_...' : 'pk_test_...'})
                        </label>
                        <input
                          name={`watan_stripe_pk_${slot}`}
                          autoComplete="off"
                          data-lpignore="true"
                          className={inputCls}
                          style={inputStyle}
                          placeholder={isLive ? 'pk_live_...' : 'pk_test_...'}
                          value={view.publishableKey}
                          onChange={(e) => setView((prev) => ({ ...prev, publishableKey: e.target.value }))}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-admin-muted font-bold">
                            Secret Key ({isLive ? 'sk_live_...' : 'sk_test_...'})
                          </label>
                          <div className="relative">
                            <input
                              name={`watan_stripe_sk_${slot}`}
                              autoComplete="new-password"
                              data-lpignore="true"
                              type={showSec ? 'text' : 'password'}
                              className={`${inputCls} pr-10`}
                              style={inputStyle}
                              placeholder={view.secretKeyMasked ? `Saved: ${view.secretKeyMasked}` : (isLive ? 'sk_live_...' : 'sk_test_...')}
                              value={secIn}
                              onChange={(e) => setSecIn(e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => setShowSec((v) => !v)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-muted hover:text-admin-foreground"
                            >
                              {showSec ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs text-admin-muted font-bold">Webhook Secret (whsec_...)</label>
                          <div className="relative">
                            <input
                              name={`watan_stripe_wh_${slot}`}
                              autoComplete="new-password"
                              data-lpignore="true"
                              type={showWh ? 'text' : 'password'}
                              className={`${inputCls} pr-10`}
                              style={inputStyle}
                              placeholder={view.webhookSecretMasked ? `Saved: ${view.webhookSecretMasked}` : 'whsec_...'}
                              value={whIn}
                              onChange={(e) => setWhIn(e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => setShowWh((v) => !v)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-muted hover:text-admin-foreground"
                            >
                              {showWh ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-admin-muted">
                          {view.updatedAt ? `Updated: ${new Date(view.updatedAt).toLocaleString('en-GB')}` : 'Leave secret blank to keep saved key.'}
                        </span>
                        <button
                          type="button"
                          disabled={savingStripeSlot === `save-${slot}`}
                          onClick={() =>
                            handleStripeAction(
                              {
                                action: 'saveSlot',
                                slot,
                                publishableKey: view.publishableKey.trim(),
                                secretKey: secIn.trim(),
                                webhookSecret: whIn.trim(),
                              },
                              `save-${slot}`,
                              `Saved ${slot.toUpperCase()} Stripe keys securely!`
                            )
                          }
                          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-black hover:opacity-90 disabled:opacity-50"
                        >
                          <Save size={14} /> {savingStripeSlot === `save-${slot}` ? 'Saving...' : `Save ${isLive ? 'Live' : 'Test'} Keys`}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {isSuperAdmin && (
                  <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-primary" />
                      <h2 className="font-extrabold text-admin-foreground">Super Admin Integrations (`config/app`)</h2>
                    </div>
                    <div>
                      <label className="text-xs text-admin-muted font-bold">Stripe Backend URL (e.g. https://watan-online.vercel.app)</label>
                      <input className={inputCls} style={inputStyle} value={appConfig.stripeBackendUrl || ''} onChange={(e) => setAppConfig({ ...appConfig, stripeBackendUrl: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs text-admin-muted font-bold">MSG91 Auth Key</label>
                        <input type="password" className={inputCls} style={inputStyle} value={appConfig.msg91AuthKey || ''} onChange={(e) => setAppConfig({ ...appConfig, msg91AuthKey: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs text-admin-muted font-bold">MSG91 Template ID</label>
                        <input className={inputCls} style={inputStyle} value={appConfig.msg91TemplateId || ''} onChange={(e) => setAppConfig({ ...appConfig, msg91TemplateId: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs text-admin-muted font-bold">MSG91 Sender ID</label>
                        <input className={inputCls} style={inputStyle} value={appConfig.msg91SenderId || ''} onChange={(e) => setAppConfig({ ...appConfig, msg91SenderId: e.target.value })} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: STICKY LIVE MOBILE APP SIMULATOR */}
          <div className="xl:sticky xl:top-20 rounded-2xl border p-4" style={{ background: 'var(--admin-card)', borderColor: 'var(--admin-border)' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-admin-muted">
                Mobile App Simulator
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary">
                ● Live Preview
              </span>
            </div>

            <div className="rounded-[28px] border-2 p-4 min-h-[540px] flex flex-col" style={{ background: '#0E0D0B', borderColor: '#2E2A22' }}>
              <div className="w-16 h-1 rounded-full bg-white/15 mx-auto mb-4" />

              {tab === 'onboarding' && (
                <div className="flex-1 flex flex-col items-center text-center justify-between py-2">
                  <div>
                    {appConfig.logoUrl ? (
                      <img src={appConfig.logoUrl} alt="Logo" className="h-10 mx-auto object-contain mb-3" />
                    ) : (
                      <p className="text-white font-serif text-2xl tracking-wide mb-3">Watan</p>
                    )}

                    {previewAuth === 'welcome' && (
                      <>
                        <p className="text-white font-serif text-xl leading-tight">
                          {appConfig.welcomeHeadline} <span className="italic" style={{ color: '#D4B275' }}>{appConfig.welcomeHeadlineAccent}</span>
                        </p>
                        <div className="mt-4 rounded-t-[80px] rounded-b-xl overflow-hidden border" style={{ borderColor: '#2E2A22' }}>
                          {appConfig.welcomeSignatureImage && (
                            <img src={appConfig.welcomeSignatureImage} alt="Hero" className="w-full h-40 object-cover" />
                          )}
                        </div>
                        <div className="flex items-center justify-between text-left mt-3 px-1">
                          <div>
                            <p className="text-[9px] tracking-widest text-white/50">{appConfig.welcomeSignatureSub}</p>
                            <p className="text-xs font-bold text-white">{appConfig.welcomeSignatureName}</p>
                          </div>
                          <span className="text-[11px] font-mono px-2 py-1 rounded-md text-[#D4B275]" style={{ background: '#1A1814' }}>£39.00</span>
                        </div>
                      </>
                    )}

                    {previewAuth === 'signin' && (
                      <div className="mt-6 rounded-2xl p-4 text-left border space-y-3" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                        <p className="text-white font-serif text-lg">{appConfig.signInTitle} <span className="italic text-[#D4B275]">friend.</span></p>
                        <p className="text-[11px] text-white/50">{appConfig.signInSubtitle}</p>
                        <div className="px-3 py-2.5 rounded-xl border text-xs text-white/60" style={{ background: '#0E0D0B', borderColor: '#2E2A22' }}>🇬🇧 +44 7XXX XXX XXX</div>
                        <div className="py-2.5 rounded-xl text-center text-xs font-bold text-[#0E0D0B]" style={{ background: '#D4B275' }}>{appConfig.signInBtn} →</div>
                      </div>
                    )}

                    {previewAuth === 'register' && (
                      <div className="mt-4 space-y-2.5 text-left">
                        <div className="px-2.5 py-1.5 rounded-full border text-[9px] font-bold text-center text-[#D4B275]" style={{ borderColor: '#B8892B', background: '#1A1814' }}>
                          {appConfig.registerPromoPill}
                        </div>
                        <div className="rounded-2xl p-3.5 border space-y-2" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                          <p className="text-white font-serif text-base">{appConfig.registerTitle}</p>
                          <div className="px-2.5 py-1.5 rounded-lg text-[10px] text-white/40" style={{ background: '#0E0D0B' }}>Full Name</div>
                          <div className="px-2.5 py-1.5 rounded-lg text-[10px] text-white/40" style={{ background: '#0E0D0B' }}>Email Address</div>
                          <div className="px-2.5 py-1.5 rounded-lg text-[10px] text-white/40" style={{ background: '#0E0D0B' }}>🇬🇧 +44 Mobile</div>
                        </div>
                      </div>
                    )}

                    {previewAuth === 'otp' && (
                      <div className="mt-8 space-y-3">
                        <p className="text-white font-serif text-lg">
                          {appConfig.otpTitle} <span className="italic text-[#D4B275]">{appConfig.otpTitleAccent}</span>
                        </p>
                        <p className="text-[10px] text-white/50">Enter 6-digit code sent to +44 7700 900123</p>
                        <div className="flex justify-center gap-1.5">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div key={n} className="w-8 h-10 rounded-lg border flex items-center justify-center text-white font-mono text-sm" style={{ background: '#1A1814', borderColor: n === 1 ? '#D4B275' : '#2E2A22' }}>
                              {n === 1 ? '4' : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {previewAuth === 'welcome' && (
                    <div className="w-full space-y-2 mt-4">
                      <div className="py-2.5 rounded-xl text-xs font-bold text-[#0E0D0B] flex items-center justify-center gap-1.5" style={{ background: '#D4B275' }}>
                        {appConfig.welcomeExploreBtn} <ArrowRight size={13} />
                      </div>
                      <p className="text-[10px] text-white/40">{appConfig.welcomeSubtitle}</p>
                      <div className="py-2 rounded-xl border text-xs text-white font-semibold" style={{ borderColor: '#2E2A22', background: '#1A1814' }}>
                        {appConfig.welcomeSignInBtn}
                      </div>
                      <p className="text-[10px] text-[#D4B275] underline">{appConfig.welcomeCreateBtn}</p>
                    </div>
                  )}
                </div>
              )}

              {tab === 'pages' && (() => {
                const fn = { ...(DEFAULT_APP_CONFIG.footerNav!), ...(appConfig.footerNav || {}) };
                const cur = { ...(DEFAULT_APP_CONFIG.pages?.[selectedPageId] || {}), ...(appConfig.pages?.[selectedPageId] || {}) };
                const activeLocs = locations.filter((l) => l.active !== false);

                if (selectedPageId === 'splash') {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-between text-center py-4">
                      <p className="text-[10px] tracking-[0.2em] uppercase text-[#D4B275]">{cur.headerSubtitle || 'EST. LONDON | 100% HALAL'}</p>
                      <div className="space-y-2 my-3">
                        <p className="text-sm text-[#D4B275]/90">خوش آمدید</p>
                        {appConfig.logoUrl ? (
                          <img src={appConfig.logoUrl} alt="Logo" className="h-12 mx-auto object-contain" />
                        ) : (
                          <p className="text-white font-serif text-3xl tracking-wide">{cur.headerTitle || 'Watan'}</p>
                        )}
                        <p className="text-[9px] tracking-[0.35em] text-[#D4B275]">RESTAURANT</p>
                        <p className="text-xs text-white/60 italic pt-1">{cur.footerText || 'A taste of home.'}</p>
                      </div>
                      <div className="w-full space-y-2">
                        <p className="text-[9px] tracking-widest uppercase text-white/45">London Branches ({activeLocs.length})</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {activeLocs.slice(0, 4).map((l) => (
                            <div key={l.id} className="rounded-lg py-1.5 px-2 border text-[10px] font-semibold text-white" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                              {l.shortName}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                if (selectedPageId === 'locations') {
                  return (
                    <div className="flex-1 flex flex-col space-y-2.5 text-left">
                      <div className="text-center pb-1">
                        <p className="text-[9px] tracking-widest uppercase text-[#D4B275]">{cur.headerSubtitle}</p>
                        <p className="text-white font-serif text-lg mt-0.5">{cur.headerTitle}</p>
                      </div>
                      <div className="space-y-2 overflow-y-auto max-h-[380px] pr-0.5">
                        {activeLocs.map((l) => (
                          <div key={l.id} className="rounded-xl p-2.5 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-white">{l.name}</p>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${l.isClosedOverride ? 'bg-amber-500/20 text-amber-400' : 'bg-secondary/20 text-secondary'}`}>
                                {l.isClosedOverride ? 'Paused' : 'Open'}
                              </span>
                            </div>
                            <p className="text-[9px] text-white/50 mt-0.5">{l.address} {l.postcode}</p>
                            <p className="text-[9px] text-[#D4B275] mt-1">Col ~{l.prepTimeMins}m · Del ~{l.deliveryTimeMins}m</p>
                          </div>
                        ))}
                      </div>
                      <p className="text-[9px] text-center text-white/40 pt-1">{cur.footerText}</p>
                    </div>
                  );
                }

                if (selectedPageId === 'drawer') {
                  return (
                    <div className="flex-1 rounded-2xl overflow-hidden flex flex-col text-left" style={{ background: '#FFFFFF' }}>
                      <div className="p-4" style={{ background: 'linear-gradient(135deg, #0E0D0B, #8E6A22)' }}>
                        <div className="w-10 h-10 rounded-full bg-[#B8892B] text-white font-bold text-sm flex items-center justify-center mb-2">WG</div>
                        <p className="text-[10px] text-white/75">Hello,</p>
                        <p className="text-sm font-extrabold text-white">Watan Guest</p>
                      </div>
                      <div className="p-3 space-y-1.5 flex-1 text-[10px] font-semibold text-gray-800">
                        <p className="text-[8px] font-bold tracking-widest text-gray-400 px-1">MAIN NAVIGATION</p>
                        {['Home', 'Your Orders', 'Notifications', 'Wishlist & Saved', 'Saved Addresses', 'My Profile'].map((item) => (
                          <div key={item} className="px-2 py-1 rounded-lg bg-[#F7F5F0] flex justify-between"><span>{item}</span><span className="text-gray-400">›</span></div>
                        ))}
                        <p className="text-[8px] font-bold tracking-widest text-gray-400 px-1 pt-1">SUPPORT &amp; LEGAL</p>
                        {['Help & Support', 'FAQ', 'Refer & Earn', 'Privacy & Terms'].map((item) => (
                          <div key={item} className="px-2 py-1 rounded-lg bg-[#F7F5F0] flex justify-between"><span>{item}</span><span className="text-gray-400">›</span></div>
                        ))}
                      </div>
                      <div className="px-3 pb-3 text-center space-y-1.5">
                        <div className="py-1.5 rounded-xl text-[10px] font-bold text-red-600 bg-red-50">{cur.primaryCta || 'Sign Out'}</div>
                        <p className="text-[9px] font-extrabold text-[#B8892B] tracking-widest">{fn.drawerBrand}</p>
                        <p className="text-[8px] text-gray-400">{fn.drawerVersion}</p>
                      </div>
                    </div>
                  );
                }

                if (selectedPageId === 'profile') {
                  return (
                    <div className="flex-1 rounded-2xl overflow-hidden flex flex-col text-left" style={{ background: '#F7F5F0' }}>
                      <div className="p-3.5" style={{ background: 'linear-gradient(135deg, #0E0D0B, #8E6A22)' }}>
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full bg-white text-[#0E0D0B] font-extrabold text-xs flex items-center justify-center">WG</div>
                          <div>
                            <p className="text-xs font-extrabold text-white">Watan Guest</p>
                            <p className="text-[9px] text-white/75">+447036592351</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 mt-3 bg-black/30 rounded-xl p-2 text-center">
                          <div><p className="text-xs font-bold text-white">780</p><p className="text-[7px] text-white/60">POINTS</p></div>
                          <div><p className="text-xs font-bold text-white">0</p><p className="text-[7px] text-white/60">WISHLIST</p></div>
                          <div><p className="text-xs font-bold text-white">4</p><p className="text-[7px] text-white/60">ORDERS</p></div>
                        </div>
                      </div>
                      <div className="p-3 space-y-2 flex-1">
                        <div className="bg-white rounded-xl p-2.5 border border-[#E4DFD3]">
                          <p className="text-[10px] font-bold text-[#161310]">Refer a Friend</p>
                          <p className="text-[9px] text-gray-500">{appConfig.referralHeadline}</p>
                          <p className="text-[10px] font-mono font-bold text-[#B8892B] mt-1">CODE: {appConfig.referralCode}</p>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-[#E4DFD3] space-y-1 text-[9px] font-semibold text-[#161310]">
                          <p>My Orders · Favourites &amp; Wishlist</p>
                          <p>Notifications · Preferred Branch</p>
                          <p>Saved Addresses · {cur.primaryCta || 'Edit Profile'}</p>
                        </div>
                        <div className="py-1.5 rounded-xl text-center text-[10px] font-bold text-red-600 bg-red-50">{cur.secondaryCta || 'Sign Out Account'}</div>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center text-[8px] text-gray-500 bg-white py-2 border-t border-[#E4DFD3]">
                        <span>{fn.tabMenu}</span><span>{fn.tabBranch}</span><span>{fn.tabOrders}</span><span className="text-[#B8892B] font-bold">{fn.tabProfile}</span>
                      </div>
                    </div>
                  );
                }

                if (selectedPageId === 'menu') {
                  return (
                    <div className="flex-1 flex flex-col space-y-2.5 text-left">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-white">{cur.headerTitle || 'Watan Menu'}</p>
                        <span className="text-[9px] px-2 py-0.5 rounded-full text-[#D4B275] border" style={{ borderColor: '#2E2A22' }}>📍 Southall</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg text-[9px] text-white/45 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                        🔍 {cur.headerSubtitle}
                      </div>
                      <div className="rounded-lg p-2 border" style={{ background: '#1A1814', borderColor: '#B8892B' }}>
                        <p className="text-[9px] font-bold text-[#D4B275]">{appConfig.promoBannerTitle}</p>
                      </div>
                      <div className="flex gap-1 overflow-hidden">
                        {['All', 'Kebabs', 'Specials', 'Curries'].map((c, i) => (
                          <span key={c} className={`text-[8px] px-2 py-1 rounded-full font-bold ${i === 0 ? 'bg-[#D4B275] text-[#0E0D0B]' : 'bg-[#1A1814] text-white/60'}`}>{c}</span>
                        ))}
                      </div>
                      <div className="rounded-xl p-2.5 border flex items-center justify-between" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                        <div>
                          <p className="text-[11px] font-bold text-white">Afghani Mix Grill</p>
                          <p className="text-[10px] font-mono text-[#D4B275]">£39.00</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg text-[9px] font-bold text-[#0E0D0B]" style={{ background: '#D4B275' }}>+ {cur.secondaryCta || 'Add'}</span>
                      </div>
                      <div className="mt-auto py-2 rounded-xl text-center text-[10px] font-bold text-[#0E0D0B]" style={{ background: '#D4B275' }}>
                        {cur.primaryCta || 'View Basket'} →
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center text-[8px] text-white/60 bg-[#1A1814] rounded-xl py-1.5">
                        <span className="text-[#D4B275] font-bold">{fn.tabMenu}</span><span>{fn.tabBranch}</span><span>{fn.tabOrders}</span><span>{fn.tabProfile}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="rounded-xl p-3 border text-center" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                        <p className="text-[9px] tracking-widest uppercase text-[#D4B275]">{fn.headerTagline}</p>
                        <p className="text-white font-serif text-lg mt-1">{cur.headerTitle || selectedPageId}</p>
                        <p className="text-[10px] text-white/60 mt-0.5">{cur.headerSubtitle}</p>
                      </div>
                      {cur.imageUrl && (
                        <img src={cur.imageUrl} alt="Banner" className="w-full h-24 object-cover rounded-xl border" style={{ borderColor: '#2E2A22' }} />
                      )}
                      {cur.primaryCta && (
                        <div className="py-2.5 rounded-xl text-center text-xs font-bold text-[#0E0D0B]" style={{ background: '#D4B275' }}>
                          {cur.primaryCta}
                        </div>
                      )}
                      {cur.secondaryCta && (
                        <div className="py-2 rounded-xl border text-center text-[11px] font-semibold text-white" style={{ borderColor: '#2E2A22', background: '#1A1814' }}>
                          {cur.secondaryCta}
                        </div>
                      )}
                      <p className="text-[10px] text-center text-white/45">{cur.footerText}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t space-y-2" style={{ borderColor: '#2E2A22' }}>
                      <div className="grid grid-cols-4 gap-1 text-center text-[9px] text-white/70 bg-[#1A1814] rounded-xl py-2 px-1">
                        <span>{fn.tabMenu}</span>
                        <span>{fn.tabBranch}</span>
                        <span>{fn.tabOrders}</span>
                        <span className="text-[#D4B275] font-bold">{fn.tabProfile}</span>
                      </div>
                      <p className="text-center text-[9px] text-white/40">{fn.drawerBrand} · {fn.drawerVersion}</p>
                    </div>
                  </div>
                );
              })()}

              {tab === 'banners' && (
                <div className="space-y-4">
                  <div className="rounded-xl p-3 border" style={{ background: '#1A1814', borderColor: '#B8892B' }}>
                    <p className="text-[11px] font-bold text-[#D4B275]">{appConfig.promoBannerTitle}</p>
                    <p className="text-[10px] text-white/60 mt-1">{appConfig.promoBannerSub}</p>
                  </div>
                  <div className="rounded-xl p-3 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                    <p className="text-[10px] text-white/50">Referral Code</p>
                    <p className="text-sm font-mono font-bold text-white mt-0.5">{appConfig.referralCode}</p>
                    <p className="text-[10px] text-[#D4B275] mt-1">{appConfig.referralHeadline}</p>
                  </div>
                  <div className="rounded-xl p-3 border space-y-1.5" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                    <p className="text-[10px] font-bold text-white flex items-center gap-1.5"><Phone size={11} className="text-[#D4B275]" /> {appConfig.supportPhone}</p>
                    <p className="text-[10px] text-white/70 flex items-center gap-1.5"><Mail size={11} className="text-[#D4B275]" /> {appConfig.supportEmail}</p>
                    <p className="text-[9px] text-white/40">{appConfig.supportHoursWeekday} · {appConfig.appVersion}</p>
                  </div>
                </div>
              )}

              {tab === 'branches' && (
                <div className="space-y-2.5">
                  {locations.map((l) => (
                    <div key={l.id} className="rounded-xl p-3 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-white">{l.name}</p>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-secondary/20 text-secondary">Open</span>
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5">{l.address} {l.postcode}</p>
                      <p className="text-[9px] text-[#D4B275] mt-1">
                        {l.collectionEnabled ? `Col ~${l.prepTimeMins}m` : ''} {l.deliveryEnabled ? `· Del ~${l.deliveryTimeMins}m · min £${(l.minDeliveryOrderPence / 100).toFixed(2)}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'promos' && (
                <div className="space-y-2.5">
                  {promos.map((p) => (
                    <div key={p.code} className="rounded-xl p-3 border flex items-center justify-between" style={{ background: '#1A1814', borderColor: p.active ? '#D4B275' : '#2E2A22' }}>
                      <div>
                        <p className="text-xs font-mono font-bold text-white">{p.code}</p>
                        <p className="text-[10px] text-white/50">
                          {p.type === 'percent' ? `${p.value}% off` : `£${(p.value / 100).toFixed(2)} off`} · min £{(p.minPence / 100).toFixed(2)}
                        </p>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${p.active ? 'bg-secondary/20 text-secondary' : 'bg-white/10 text-white/40'}`}>
                        {p.active ? 'Active' : 'Off'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'legal' && (
                <div className="space-y-2 text-left max-h-[470px] overflow-y-auto pr-1">
                  <p className="text-xs font-bold text-[#D4B275]">Privacy Policy ({(appConfig.privacySections || []).length} sections)</p>
                  {(appConfig.privacySections || []).map((s, i) => (
                    <div key={`p-${i}`} className="rounded-xl p-2.5 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                      <p className="text-[10px] font-bold text-white">{s.title}</p>
                      <p className="text-[9px] text-white/55 mt-0.5">{s.body}</p>
                    </div>
                  ))}
                  <p className="text-xs font-bold text-[#D4B275] pt-2">Terms &amp; Conditions ({(appConfig.termsSections || []).length} sections)</p>
                  {(appConfig.termsSections || []).map((s, i) => (
                    <div key={`t-${i}`} className="rounded-xl p-2.5 border" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                      <p className="text-[10px] font-bold text-white">{s.title}</p>
                      <p className="text-[9px] text-white/55 mt-0.5">{s.body}</p>
                    </div>
                  ))}
                  <p className="text-xs font-bold text-[#D4B275] pt-2">FAQs ({(appConfig.faqs || []).length} categories)</p>
                  {(appConfig.faqs || []).map((c) => (
                    <div key={c.id} className="rounded-xl p-2.5 border space-y-1" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                      <p className="text-[10px] font-bold text-white">{c.category} ({c.items.length})</p>
                      {c.items.map((qa, j) => (
                        <p key={j} className="text-[9px] text-white/55">• {qa.q}</p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {tab === 'notifications' && (
                <div className="space-y-3">
                  <p className="text-[10px] text-white/40 text-center">Lock-Screen Preview</p>
                  <div className="rounded-2xl p-3.5 border backdrop-blur" style={{ background: '#1A1814', borderColor: '#D4B275' }}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold text-[#D4B275]">WATAN</span>
                      <span className="text-[9px] text-white/40">now</span>
                    </div>
                    <p className="text-xs font-bold text-white">{newNotif.title || 'Your notification title'}</p>
                    <p className="text-[10px] text-white/60 mt-0.5">{newNotif.body || 'Your message preview appears here in real time.'}</p>
                    {newNotif.ctaLabel && (
                      <span className="inline-block mt-2 text-[9px] font-bold px-2.5 py-1 rounded-full text-[#0E0D0B]" style={{ background: '#D4B275' }}>
                        {newNotif.ctaLabel}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {tab === 'integrations' && (
                <div className="rounded-xl p-3 border text-left space-y-2" style={{ background: '#1A1814', borderColor: '#2E2A22' }}>
                  <p className="text-xs font-bold text-white">Integration Status</p>
                  <p className="text-[10px] text-white/60">Stripe URL: {appConfig.stripeBackendUrl ? '✓ Set' : 'Not set'}</p>
                  <p className="text-[10px] text-white/60">MSG91 Sender: {appConfig.msg91SenderId || '—'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
