import { getAdminDb } from '@/lib/firebaseAdmin';

export type StripeMode = 'test' | 'live';

export interface StripeKeySlot {
  enabled: boolean;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  updatedAt?: string;
}

export interface FullStripeConfig {
  activeMode: StripeMode;
  test: StripeKeySlot;
  live: StripeKeySlot;
  source: 'firestore' | 'env' | 'none';
}

export interface StripeCredentials {
  mode: StripeMode;
  enabled: boolean;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  source: 'firestore' | 'env' | 'none';
  updatedAt?: string;
}

export function maskSecret(value: string | undefined | null): string {
  if (!value) return '';
  if (value.length <= 12) return '••••••••';
  return `${value.slice(0, 8)}••••••••${value.slice(-4)}`;
}

function isUsableKey(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0 && !val.trim().startsWith('your-');
}

function cleanSlot(raw: Record<string, unknown> | undefined, fallback: StripeKeySlot): StripeKeySlot {
  if (!raw) return fallback;
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    publishableKey: isUsableKey(raw.publishableKey) ? raw.publishableKey.trim() : fallback.publishableKey,
    secretKey: isUsableKey(raw.secretKey) ? raw.secretKey.trim() : fallback.secretKey,
    webhookSecret: isUsableKey(raw.webhookSecret) ? raw.webhookSecret.trim() : fallback.webhookSecret,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : fallback.updatedAt,
  };
}

export async function getFullStripeConfig(): Promise<FullStripeConfig> {
  const envSecret = isUsableKey(process.env.STRIPE_SECRET_KEY)
    ? process.env.STRIPE_SECRET_KEY.trim()
    : '';
  const envWebhook = isUsableKey(process.env.STRIPE_WEBHOOK_SECRET)
    ? process.env.STRIPE_WEBHOOK_SECRET.trim()
    : '';
  const envPub = isUsableKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
    ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.trim()
    : '';

  const envIsLive = envSecret.startsWith('sk_live_') || envPub.startsWith('pk_live_');

  const emptySlot: StripeKeySlot = {
    enabled: true,
    publishableKey: '',
    secretKey: '',
    webhookSecret: '',
  };

  const baseTest: StripeKeySlot = envIsLive
    ? { ...emptySlot, enabled: true }
    : { enabled: true, publishableKey: envPub, secretKey: envSecret, webhookSecret: envWebhook };

  const baseLive: StripeKeySlot = envIsLive
    ? { enabled: true, publishableKey: envPub, secretKey: envSecret, webhookSecret: envWebhook }
    : { ...emptySlot, enabled: false };

  const adminDb = getAdminDb();
  if (adminDb) {
    try {
      const snap = await adminDb.collection('secrets').doc('stripe').get();
      if (snap.exists) {
        const d = snap.data() || {};
        // Support new dual-slot format AND legacy flat format
        const legacyMode: StripeMode =
          d.mode === 'live' ||
          (typeof d.secretKey === 'string' && d.secretKey.startsWith('sk_live_')) ||
          (typeof d.publishableKey === 'string' && d.publishableKey.startsWith('pk_live_'))
            ? 'live'
            : 'test';

        const legacyTestFallback: StripeKeySlot =
          !d.test && legacyMode === 'test'
            ? cleanSlot(d, baseTest)
            : baseTest;
        const legacyLiveFallback: StripeKeySlot =
          !d.live && legacyMode === 'live'
            ? cleanSlot(d, baseLive)
            : baseLive;

        const test = cleanSlot(d.test as Record<string, unknown> | undefined, legacyTestFallback);
        const live = cleanSlot(d.live as Record<string, unknown> | undefined, legacyLiveFallback);
        const activeMode: StripeMode = d.activeMode === 'live' || (!d.activeMode && legacyMode === 'live') ? 'live' : 'test';

        return { activeMode, test, live, source: 'firestore' };
      }
    } catch {
      // Fall back to env vars
    }
  }

  return {
    activeMode: envIsLive ? 'live' : 'test',
    test: baseTest,
    live: baseLive,
    source: envSecret || envPub || envWebhook ? 'env' : 'none',
  };
}

export async function getStripeCredentials(): Promise<StripeCredentials> {
  const full = await getFullStripeConfig();
  const slot = full.activeMode === 'live' ? full.live : full.test;

  if (!slot.enabled) {
    return {
      mode: full.activeMode,
      enabled: false,
      publishableKey: '',
      secretKey: '',
      webhookSecret: '',
      source: full.source,
      updatedAt: slot.updatedAt,
    };
  }

  return {
    mode: full.activeMode,
    enabled: true,
    publishableKey: slot.publishableKey,
    secretKey: slot.secretKey,
    webhookSecret: slot.webhookSecret,
    source: full.source,
    updatedAt: slot.updatedAt,
  };
}
