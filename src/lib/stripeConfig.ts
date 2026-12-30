import { getAdminDb } from '@/lib/firebaseAdmin';

export interface StripeCredentials {
  mode: 'test' | 'live';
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

export async function getStripeCredentials(): Promise<StripeCredentials> {
  const envSecret = isUsableKey(process.env.STRIPE_SECRET_KEY)
    ? process.env.STRIPE_SECRET_KEY.trim()
    : '';
  const envWebhook = isUsableKey(process.env.STRIPE_WEBHOOK_SECRET)
    ? process.env.STRIPE_WEBHOOK_SECRET.trim()
    : '';
  const envPub = isUsableKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
    ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.trim()
    : '';

  const adminDb = getAdminDb();
  if (adminDb) {
    try {
      const snap = await adminDb.collection('secrets').doc('stripe').get();
      if (snap.exists) {
        const d = snap.data() || {};
        const secretKey = isUsableKey(d.secretKey) ? d.secretKey.trim() : envSecret;
        const webhookSecret = isUsableKey(d.webhookSecret) ? d.webhookSecret.trim() : envWebhook;
        const publishableKey = isUsableKey(d.publishableKey) ? d.publishableKey.trim() : envPub;
        const mode: 'test' | 'live' =
          d.mode === 'live' || secretKey.startsWith('sk_live_') || publishableKey.startsWith('pk_live_')
            ? 'live'
            : 'test';
        return {
          mode,
          publishableKey,
          secretKey,
          webhookSecret,
          source: 'firestore',
          updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
        };
      }
    } catch {
      // Fall back to environment variables if Firestore read fails
    }
  }

  const mode: 'test' | 'live' =
    envSecret.startsWith('sk_live_') || envPub.startsWith('pk_live_') ? 'live' : 'test';

  return {
    mode,
    publishableKey: envPub,
    secretKey: envSecret,
    webhookSecret: envWebhook,
    source: envSecret || envPub || envWebhook ? 'env' : 'none',
  };
}
