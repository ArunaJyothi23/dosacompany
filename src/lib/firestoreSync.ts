'use client';

import { LOCATIONS, RestaurantLocation } from '@/lib/locations';
import { MENU_ITEMS, MenuItem } from '@/lib/menuData';

export interface DietaryFilterConfig {
  id: string;
  label: string;
  field: string;
  icon?: string;
  enabled: boolean;
}

export interface LegalSection {
  title: string;
  body: string;
  bullets?: string[];
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface FaqCategory {
  id: string;
  category: string;
  items: FaqItem[];
}

export interface PromoCode {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minPence: number;
  active: boolean;
}

export interface PageUiText {
  headerTitle: string;
  headerSubtitle: string;
  primaryCta: string;
  secondaryCta: string;
  footerText: string;
  imageUrl?: string;
}

export interface FooterNavConfig {
  tabMenu: string;
  tabBranch: string;
  tabOrders: string;
  tabProfile: string;
  drawerBrand: string;
  drawerVersion: string;
  headerTagline: string;
}

export interface AppConfig {
  appVersion: string;
  promoBannerTitle: string;
  promoBannerSub: string;
  referralCode: string;
  referralHeadline: string;
  supportPhone: string;
  supportPhoneHref: string;
  supportEmail: string;
  whatsappNumber: string;
  supportHoursWeekday: string;
  supportHoursWeekend: string;
  logoUrl: string;
  welcomeHeadline: string;
  welcomeHeadlineAccent: string;
  welcomeSubtitle: string;
  welcomeExploreBtn: string;
  welcomeSignInBtn: string;
  welcomeCreateBtn: string;
  welcomeSignatureImage: string;
  welcomeSignatureName: string;
  welcomeSignatureSub: string;
  signInTitle: string;
  signInSubtitle: string;
  signInBtn: string;
  registerPromoPill: string;
  registerTitle: string;
  otpTitle: string;
  otpTitleAccent: string;
  privacyUpdated: string;
  privacySections: LegalSection[];
  termsUpdated: string;
  termsSections: LegalSection[];
  faqs: FaqCategory[];
  // Per-Page UI & Global Header/Footer
  footerNav?: FooterNavConfig;
  pages?: Record<string, PageUiText>;
  // Super Admin Integrations
  stripeBackendUrl: string;
  msg91AuthKey: string;
  msg91TemplateId: string;
  msg91SenderId: string;
}

export interface AppNotification {
  id: string;
  type: 'offer' | 'info' | 'alert';
  title: string;
  body: string;
  ctaLabel?: string;
  targetRoute?: string;
  targetUserId?: string;
  enabled: boolean;
  createdAt: string;
}

export const DEFAULT_DIETARY_FILTERS: DietaryFilterConfig[] = [
  { id: 'veg', label: 'Vegetarian', field: 'isVeg', enabled: true },
  { id: 'dairy-free', label: 'Dairy-Free', field: 'isDairyFree', enabled: true },
  { id: 'nut-free', label: 'Nut-Free', field: 'isNutFree', enabled: true },
  { id: 'gluten-free', label: 'Gluten-Free', field: 'isGlutenFree', enabled: true },
  { id: 'hot', label: 'Hot & Spicy', field: 'isHot', enabled: true },
  { id: 'mild', label: 'Mild', field: 'isMild', enabled: true },
  { id: 'halal', label: '100% Halal', field: 'isHalal', enabled: true },
  { id: 'featured', label: 'Best Sellers', field: 'isFeatured', enabled: true },
];

export const DEFAULT_PROMOS: PromoCode[] = [
  { code: 'WELCOME10', type: 'percent', value: 10, minPence: 1500, active: true },
  { code: 'WATAN5', type: 'fixed', value: 500, minPence: 3000, active: true },
];

export const DEFAULT_APP_CONFIG: AppConfig = {
  appVersion: 'v1.0.0',
  promoBannerTitle: 'WELCOME10 · 10% OFF £15+  |  WATAN5 · £5 OFF £30+',
  promoBannerSub: 'Apply at checkout · Authentic Afghan & Pakistani Halal Grill',
  referralCode: 'WATAN10',
  referralHeadline: 'Invite friends and earn £5 off instantly',
  supportPhone: '020 8571 0001',
  supportPhoneHref: 'tel:+442085710001',
  supportEmail: 'support@watanrestaurant.co.uk',
  whatsappNumber: '442085710001',
  supportHoursWeekday: '12:00 PM – 12:00 AM',
  supportHoursWeekend: '12:00 PM – 12:00 AM',
  logoUrl: '',
  welcomeHeadline: 'A taste of',
  welcomeHeadlineAccent: 'home.',
  welcomeSubtitle: 'Collection & delivery',
  welcomeExploreBtn: 'Explore the menu',
  welcomeSignInBtn: 'Sign in',
  welcomeCreateBtn: 'Create an account',
  welcomeSignatureImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
  welcomeSignatureName: 'Afghani Mix Grill',
  welcomeSignatureSub: 'SIGNATURE DISH',
  signInTitle: 'Welcome back',
  signInSubtitle: 'Sign in to your WATAN account',
  signInBtn: 'Continue',
  registerPromoPill: 'WELCOME10 · GET 10% OFF YOUR FIRST ORDER',
  registerTitle: 'Create Account',
  otpTitle: 'Verify your',
  otpTitleAccent: 'number.',
  privacyUpdated: 'December 2026',
  privacySections: [
    {
      title: '1. Introduction',
      body: 'Welcome to Watan Restaurant UK. We respect your privacy and are committed to protecting your personal data. This privacy policy explains how we look after your information when you use our mobile application and tells you about your privacy rights.',
    },
    {
      title: '2. Information We Collect',
      body: 'We may collect, use, store, and transfer the following personal data:',
      bullets: [
        'Identity Data: full name, username, or account identifier.',
        'Contact Data: delivery address, email address, and mobile phone number.',
        'Order & Transaction Data: basket details, order history, branch preferences, and payment status (card details are processed securely by Stripe and never stored on your device).',
      ],
    },
    {
      title: '3. How We Use Your Information',
      body: 'We only use your personal data when the law allows us to — most commonly to:',
      bullets: [
        'Prepare, fulfil, and deliver your food orders across our London branches.',
        'Send real-time order updates and service notifications.',
        'Improve our menu, loyalty rewards, and customer support.',
        'Comply with UK food safety, tax, and legal obligations.',
      ],
    },
    {
      title: '4. Data Security',
      body: 'Authentication tokens are stored securely using Android Keystore / iOS Keychain encryption. We apply strict access controls so only authorised team members can view operational order data.',
    },
    {
      title: '5. Contact Us',
      body: 'If you have any questions about this privacy policy or your data rights under UK GDPR, please contact us at support@watanrestaurant.co.uk.',
    },
  ],
  termsUpdated: 'December 2026',
  termsSections: [
    {
      title: '1. Ordering & Availability',
      body: 'All menu items are subject to availability at your selected Watan London branch (Southall, Ilford, Tooting, or Wood Green). Prices are displayed in GBP (£) and include applicable VAT.',
    },
    {
      title: '2. Collection & Delivery',
      body: 'Estimated preparation and delivery times are provided as a guide and may vary during peak hours. Please double-check your delivery postcode and contact number before placing an order.',
    },
    {
      title: '3. Allergens & Halal Standards',
      body: 'All meats served at Watan Restaurant are 100% Halal certified. Our kitchens handle Dairy, Nuts, Gluten, Sesame, Mustard, Fish, and Crustaceans. Please specify any allergies clearly in item notes before checkout.',
    },
    {
      title: '4. Payments & Refunds',
      body: 'Payments are processed securely via Stripe Checkout / Google Pay. Refunds for cancelled or affected orders are handled through our support team and returned to your original payment method.',
    },
    {
      title: '5. Account & Fair Use',
      body: 'Please keep your account credentials secure and notify us immediately if you suspect unauthorised access. We may update these terms from time to time from our central administration dashboard.',
    },
  ],
  faqs: [
    {
      id: 'orders',
      category: 'Orders & Delivery',
      items: [
        { q: 'How do I track my live order status?', a: 'Open the Orders tab in the bottom navigation bar and tap Track Live on any active order to see real-time updates from Accepted to Delivered or Ready for Collection.' },
        { q: 'What are the opening & delivery hours?', a: 'All four Watan London branches (Southall, Ilford, Tooting, and Wood Green) are open daily from 12:00 PM to midnight. Collection takes ~25 mins and delivery ~50 mins.' },
        { q: 'Can I modify or cancel my order after placing it?', a: 'Please call your selected branch immediately from the Help Center so our kitchen team can assist before preparation begins.' },
      ],
    },
    {
      id: 'payments',
      category: 'Payments & Rewards',
      items: [
        { q: 'What payment methods are accepted?', a: 'We accept secure card payments and Google Pay via Stripe Checkout. Card details are never stored on your device.' },
        { q: 'How do Watan Club loyalty points work?', a: 'Every eligible order earns Watan Club points automatically inside your Profile. Watch the Notifications inbox for bonus reward offers.' },
        { q: 'How do refunds and order adjustments work?', a: 'If an item is unavailable or affected, contact us by phone, email, or WhatsApp and refunds are processed back to your original payment method.' },
      ],
    },
    {
      id: 'account',
      category: 'Account & Profile',
      items: [
        { q: 'How do I update my profile or saved addresses?', a: 'Open Profile → Edit Profile to update your name, photo, gender, and preferred branch, or Profile → Saved Addresses to add, edit, or set a default delivery address.' },
        { q: 'How do I switch my preferred London branch?', a: 'Tap Preferred Branch inside Profile or use the Branch tab in the bottom bar to switch between Southall, Ilford, Tooting, and Wood Green.' },
        { q: 'Can I delete my account and personal data?', a: 'Yes. Email support@watanrestaurant.co.uk with your registered number and our team will process your deletion request in line with UK GDPR.' },
      ],
    },
  ],
  stripeBackendUrl: '',
  msg91AuthKey: '',
  msg91TemplateId: '',
  msg91SenderId: 'WATANR',
  footerNav: {
    headerTagline: 'Authentic Afghan & Pakistani Cuisine · Halal',
    tabMenu: 'Menu',
    tabBranch: 'Branch',
    tabOrders: 'Orders',
    tabProfile: 'Profile',
    drawerBrand: 'WATAN RESTAURANT',
    drawerVersion: 'v1.0.0 Premium',
  },
  pages: {
    splash: { headerTitle: 'Watan', headerSubtitle: 'EST. LONDON | 100% HALAL', primaryCta: '', secondaryCta: '', footerText: 'A taste of home.' },
    welcome: { headerTitle: 'WATAN SOUTHALL', headerSubtitle: 'A taste of home.', primaryCta: 'Explore the menu', secondaryCta: 'Sign in', footerText: 'Collection & delivery' },
    signin: { headerTitle: 'Welcome back', headerSubtitle: 'Sign in to your WATAN account', primaryCta: 'Continue', secondaryCta: 'Register Now', footerText: 'We will send a 6-digit OTP to verify your number.' },
    register: { headerTitle: 'Create Account', headerSubtitle: 'WELCOME10 · 10% OFF FIRST ORDER', primaryCta: 'Create Account', secondaryCta: 'Sign In', footerText: 'I agree to the Terms & Privacy Policy.' },
    otp: { headerTitle: 'Verify your number.', headerSubtitle: 'Enter the 6-digit code sent to your mobile', primaryCta: 'Verify & Continue', secondaryCta: 'Edit Number', footerText: 'Resend code in 00:30' },
    locations: { headerTitle: 'Choose your restaurant', headerSubtitle: '4 London Branches · Daily 12:00 – midnight', primaryCta: 'Order Now', secondaryCta: 'Change Area', footerText: 'Your basket belongs to one restaurant at a time.' },
    menu: { headerTitle: 'Watan Menu', headerSubtitle: 'Search kebabs, karahi, biryani...', primaryCta: 'View Basket', secondaryCta: 'Add', footerText: 'Prices include 20% VAT.' },
    customise: { headerTitle: 'Customise Dish', headerSubtitle: 'Choose portion & spice preferences', primaryCta: 'Add to Basket', secondaryCta: 'Cancel', footerText: 'Please mention any allergies clearly.' },
    cart: { headerTitle: 'Your Basket', headerSubtitle: 'Review items before checkout', primaryCta: 'Go to Checkout', secondaryCta: 'Clear Basket', footerText: 'Prices include 20% VAT.' },
    checkout: { headerTitle: 'Checkout', headerSubtitle: 'Collection or Delivery', primaryCta: 'Pay securely', secondaryCta: 'Apply Promo', footerText: 'Secured by Stripe · 20% VAT included.' },
    tracker: { headerTitle: 'Order Confirmed', headerSubtitle: 'Live kitchen & delivery tracker', primaryCta: 'Call Restaurant', secondaryCta: 'Back to Menu', footerText: 'Thank you for ordering from WATAN.' },
    orders: { headerTitle: 'My Orders', headerSubtitle: 'Active & past orders', primaryCta: 'Track Live Order', secondaryCta: 'Reorder', footerText: 'Tap any order to view full receipt.' },
    profile: { headerTitle: 'Profile', headerSubtitle: 'Account, addresses & rewards', primaryCta: 'Edit Profile', secondaryCta: 'Sign Out Account', footerText: 'Watan Restaurant v1.0.0' },
    editProfile: { headerTitle: 'Edit Profile', headerSubtitle: 'Photo, name & personal info', primaryCta: 'Save Changes', secondaryCta: 'Cancel', footerText: 'Changes sync automatically across devices.' },
    addresses: { headerTitle: 'Saved Addresses', headerSubtitle: 'Manage delivery addresses', primaryCta: 'Add New Address', secondaryCta: 'Set Default', footerText: 'We deliver within each branch postcode area.' },
    notifications: { headerTitle: 'Notifications', headerSubtitle: 'Order updates & Watan offers', primaryCta: 'Mark All Read', secondaryCta: 'Clear', footerText: 'Live updates from your selected branch.' },
    helpCenter: { headerTitle: 'Help & Support', headerSubtitle: 'Call, email or WhatsApp us', primaryCta: 'Call Support', secondaryCta: 'Chat on WhatsApp', footerText: 'Daily 12:00 PM – 12:00 AM' },
    faq: { headerTitle: 'Frequently Asked Questions', headerSubtitle: 'Orders, payments & rewards', primaryCta: 'Contact Support', secondaryCta: 'Back', footerText: 'Still need help? Reach our team anytime.' },
    privacy: { headerTitle: 'Privacy Policy', headerSubtitle: 'How we use & protect your data', primaryCta: 'Contact DPO', secondaryCta: 'Back', footerText: 'Updated December 2026' },
    terms: { headerTitle: 'Terms & Conditions', headerSubtitle: 'App usage guidelines', primaryCta: 'Accept & Continue', secondaryCta: 'Back', footerText: 'Updated December 2026' },
    drawer: { headerTitle: 'WATAN RESTAURANT', headerSubtitle: 'Main Navigation', primaryCta: 'Sign Out', secondaryCta: 'Close', footerText: 'v1.0.0 Premium' },
  },
};

const SYNC_EVENT = 'watan-firestore-refresh';

function emitRefresh(col: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: col }));
  }
}

async function adminWrite(payload: Record<string, unknown>, col?: string): Promise<void> {
  const res = await fetch('/api/admin/firestore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(json.message || `Server write failed (${res.status})`);
  }
  if (col) emitRefresh(col);
}

async function fetchCollection<T>(col: string): Promise<T[] | null> {
  try {
    const res = await fetch(`/api/admin/firestore?collection=${encodeURIComponent(col)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { docs?: T[] };
    return Array.isArray(json.docs) ? json.docs : null;
  } catch {
    return null;
  }
}

async function fetchDoc<T>(col: string, docId: string): Promise<T | null> {
  try {
    const res = await fetch(
      `/api/admin/firestore?collection=${encodeURIComponent(col)}&docId=${encodeURIComponent(docId)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { exists?: boolean; data?: T | null };
    return json.exists && json.data ? json.data : null;
  } catch {
    return null;
  }
}

function poll(col: string, run: () => void, intervalMs = 15000): () => void {
  if (typeof window === 'undefined') return () => undefined;
  run();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') run();
  }, intervalMs);
  const onEvent = (e: Event) => {
    const detail = (e as CustomEvent<string>).detail;
    if (!detail || detail === col) run();
  };
  window.addEventListener(SYNC_EVENT, onEvent);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener(SYNC_EVENT, onEvent);
  };
}

export function toFirestoreMenuItem(item: MenuItem): Record<string, unknown> {
  const dietaryTags: string[] = [];
  if (item.isVegetarian) dietaryTags.push('veg');
  if (!item.isDairy) dietaryTags.push('dairy-free');
  if (!item.hasNuts) dietaryTags.push('nut-free');
  if (item.spiceLevel === 'hot') dietaryTags.push('hot');
  if (item.spiceLevel === 'mild') dietaryTags.push('mild');
  dietaryTags.push('halal');

  return {
    ...item,
    pricePence: item.price,
    isVeg: item.isVegetarian,
    isHot: item.spiceLevel === 'hot',
    isMild: item.spiceLevel === 'mild',
    isFeatured: item.featured,
    isHalal: true,
    dietaryTags,
    updatedAt: new Date().toISOString(),
  };
}

let seedInFlight: Promise<{ seeded: boolean }> | null = null;
let seedChecked = false;

export async function seedFirestoreIfNeeded(force = false): Promise<{ seeded: boolean }> {
  if (!force && seedChecked) return { seeded: false };
  if (!force && seedInFlight) return seedInFlight;

  const run = async (): Promise<{ seeded: boolean }> => {
    if (!force) {
      const existing = await fetchCollection('menu');
      if (existing && existing.length > 0) {
        seedChecked = true;
        return { seeded: false };
      }
    }

    const items: { collection: string; docId: string; data: Record<string, unknown> }[] = [];
    for (const loc of LOCATIONS) {
      items.push({ collection: 'locations', docId: loc.id, data: loc as unknown as Record<string, unknown> });
    }
    for (const item of MENU_ITEMS) {
      items.push({ collection: 'menu', docId: item.id, data: toFirestoreMenuItem(item) });
    }
    items.push({
      collection: 'config',
      docId: 'dietary',
      data: { filters: DEFAULT_DIETARY_FILTERS, updatedAt: new Date().toISOString() },
    });
    items.push({
      collection: 'config',
      docId: 'app',
      data: { ...DEFAULT_APP_CONFIG, updatedAt: new Date().toISOString() },
    });
    for (const promo of DEFAULT_PROMOS) {
      items.push({ collection: 'promos', docId: promo.code, data: promo as unknown as Record<string, unknown> });
    }

    await adminWrite({ action: 'batchSet', items });
    emitRefresh('');
    seedChecked = true;
    return { seeded: true };
  };

  if (force) return run();
  seedInFlight = run().finally(() => {
    seedInFlight = null;
  });
  return seedInFlight;
}

export function subscribeMenu(onData: (items: MenuItem[]) => void): () => void {
  return poll('menu', () => {
    fetchCollection<MenuItem & { pricePence?: number; isVeg?: boolean; isFeatured?: boolean }>('menu').then((docs) => {
      if (!docs || docs.length === 0) {
        onData(MENU_ITEMS);
        return;
      }
      onData(
        docs.map((data) => ({
          ...data,
          price: typeof data.pricePence === 'number' ? data.pricePence : data.price,
          isVegetarian: typeof data.isVeg === 'boolean' ? data.isVeg : data.isVegetarian,
          featured: typeof data.isFeatured === 'boolean' ? data.isFeatured : data.featured,
        }))
      );
    });
  });
}

export async function saveMenuItemToFirestore(item: MenuItem): Promise<void> {
  await adminWrite({ action: 'set', collection: 'menu', docId: item.id, data: toFirestoreMenuItem(item) }, 'menu');
}

export async function deleteMenuItemFromFirestore(id: string): Promise<void> {
  await adminWrite({ action: 'delete', collection: 'menu', docId: id }, 'menu');
}

export function subscribeLocations(onData: (locs: RestaurantLocation[]) => void): () => void {
  return poll('locations', () => {
    fetchCollection<RestaurantLocation>('locations').then((docs) => {
      onData(docs && docs.length > 0 ? docs : LOCATIONS);
    });
  });
}

export async function saveLocationToFirestore(loc: RestaurantLocation): Promise<void> {
  await adminWrite({ action: 'set', collection: 'locations', docId: loc.id, data: loc as unknown as Record<string, unknown> }, 'locations');
}

export async function deleteLocationFromFirestore(id: string): Promise<void> {
  await adminWrite({ action: 'delete', collection: 'locations', docId: id }, 'locations');
}

export function subscribeDietaryConfig(onData: (filters: DietaryFilterConfig[]) => void): () => void {
  return poll('config', () => {
    fetchDoc<{ filters?: DietaryFilterConfig[] }>('config', 'dietary').then((data) => {
      onData(data?.filters?.length ? data.filters : DEFAULT_DIETARY_FILTERS);
    });
  });
}

export async function saveDietaryConfigToFirestore(filters: DietaryFilterConfig[]): Promise<void> {
  await adminWrite({ action: 'set', collection: 'config', docId: 'dietary', data: { filters, updatedAt: new Date().toISOString() } }, 'config');
}

export function subscribePromos(onData: (promos: PromoCode[]) => void): () => void {
  return poll('promos', () => {
    fetchCollection<PromoCode>('promos').then((docs) => {
      onData(docs && docs.length > 0 ? docs : DEFAULT_PROMOS);
    });
  });
}

export async function savePromoToFirestore(promo: PromoCode): Promise<void> {
  const code = promo.code.trim().toUpperCase();
  await adminWrite({ action: 'set', collection: 'promos', docId: code, data: { ...promo, code } }, 'promos');
}

export async function deletePromoFromFirestore(code: string): Promise<void> {
  await adminWrite({ action: 'delete', collection: 'promos', docId: code.trim().toUpperCase() }, 'promos');
}

export function subscribeAppConfig(onData: (cfg: AppConfig) => void): () => void {
  return poll('config', () => {
    fetchDoc<Partial<AppConfig>>('config', 'app').then((data) => {
      onData({ ...DEFAULT_APP_CONFIG, ...(data || {}) });
    });
  });
}

export async function saveAppConfigToFirestore(cfg: AppConfig): Promise<void> {
  await adminWrite({ action: 'set', collection: 'config', docId: 'app', data: { ...cfg, updatedAt: new Date().toISOString() } }, 'config');
}

export function subscribeNotifications(onData: (list: AppNotification[]) => void): () => void {
  return poll('notifications', () => {
    fetchCollection<AppNotification>('notifications').then((docs) => {
      const list = (docs || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(list);
    });
  });
}

export async function saveNotificationToFirestore(notif: AppNotification): Promise<void> {
  await adminWrite({ action: 'set', collection: 'notifications', docId: notif.id, data: notif as unknown as Record<string, unknown> }, 'notifications');
}

export async function deleteNotificationFromFirestore(id: string): Promise<void> {
  await adminWrite({ action: 'delete', collection: 'notifications', docId: id }, 'notifications');
}
