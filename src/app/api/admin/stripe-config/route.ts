import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import {
  FullStripeConfig,
  StripeMode,
  getFullStripeConfig,
  maskSecret,
} from '@/lib/stripeConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function serializeConfig(full: FullStripeConfig) {
  return {
    activeMode: full.activeMode,
    source: full.source,
    test: {
      enabled: full.test.enabled,
      publishableKey: full.test.publishableKey,
      hasSecretKey: Boolean(full.test.secretKey),
      secretKeyMasked: maskSecret(full.test.secretKey),
      hasWebhookSecret: Boolean(full.test.webhookSecret),
      webhookSecretMasked: maskSecret(full.test.webhookSecret),
      updatedAt: full.test.updatedAt ?? null,
    },
    live: {
      enabled: full.live.enabled,
      publishableKey: full.live.publishableKey,
      hasSecretKey: Boolean(full.live.secretKey),
      secretKeyMasked: maskSecret(full.live.secretKey),
      hasWebhookSecret: Boolean(full.live.webhookSecret),
      webhookSecretMasked: maskSecret(full.live.webhookSecret),
      updatedAt: full.live.updatedAt ?? null,
    },
  };
}

export async function GET() {
  const full = await getFullStripeConfig();
  return NextResponse.json(serializeConfig(full));
}

interface UpdateStripeBody {
  action?: 'saveSlot' | 'setActiveMode' | 'toggleEnabled';
  slot?: StripeMode;
  activeMode?: StripeMode;
  enabled?: boolean;
  publishableKey?: string;
  secretKey?: string;
  webhookSecret?: string;
  role?: string;
}

export async function POST(req: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json(
      { error: 'ADMIN_DB_NOT_CONFIGURED', message: 'FIREBASE_SERVICE_ACCOUNT_JSON is not configured.' },
      { status: 503 }
    );
  }

  let body: UpdateStripeBody;
  try {
    body = (await req.json()) as UpdateStripeBody;
  } catch {
    return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid JSON body.' }, { status: 400 });
  }

  const role = body.role || '';
  if (role !== 'SUPER_ADMIN' && role !== 'CENTRAL_OPS') {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Only Super Admin or Watan Admin can manage Stripe keys.' },
      { status: 403 }
    );
  }

  const existing = await getFullStripeConfig();
  const updatedAt = new Date().toISOString();
  const next: FullStripeConfig = {
    activeMode: existing.activeMode,
    test: { ...existing.test },
    live: { ...existing.live },
    source: 'firestore',
  };

  if (body.action === 'toggleEnabled') {
    if (role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'FORBIDDEN', message: 'Only Super Admin can enable or disable Stripe key slots.' },
        { status: 403 }
      );
    }
    const target: StripeMode = body.slot === 'live' ? 'live' : 'test';
    next[target].enabled = Boolean(body.enabled);
    next[target].updatedAt = updatedAt;
  } else if (body.action === 'setActiveMode') {
    const mode: StripeMode = body.activeMode === 'live' ? 'live' : 'test';
    if (!next[mode].enabled) {
      return NextResponse.json(
        {
          error: 'SLOT_DISABLED',
          message: `${mode.toUpperCase()} keys are disabled. Super Admin must enable them first.`,
        },
        { status: 400 }
      );
    }
    next.activeMode = mode;
  } else {
    // saveSlot (default)
    const target: StripeMode = body.slot === 'live' ? 'live' : 'test';
    const cur = next[target];

    const publishableKey =
      typeof body.publishableKey === 'string' && body.publishableKey.trim()
        ? body.publishableKey.trim()
        : cur.publishableKey;
    const secretKey =
      typeof body.secretKey === 'string' && body.secretKey.trim()
        ? body.secretKey.trim()
        : cur.secretKey;
    const webhookSecret =
      typeof body.webhookSecret === 'string' && body.webhookSecret.trim()
        ? body.webhookSecret.trim()
        : cur.webhookSecret;

    const expectedPubPrefix = target === 'live' ? 'pk_live_' : 'pk_test_';
    const expectedSecPrefix = target === 'live' ? 'sk_live_' : 'sk_test_';

    if (publishableKey && !publishableKey.startsWith(expectedPubPrefix)) {
      return NextResponse.json(
        { error: 'INVALID_KEY', message: `${target.toUpperCase()} Publishable Key must start with ${expectedPubPrefix}` },
        { status: 400 }
      );
    }
    if (secretKey && !secretKey.startsWith(expectedSecPrefix)) {
      return NextResponse.json(
        { error: 'INVALID_KEY', message: `${target.toUpperCase()} Secret Key must start with ${expectedSecPrefix}` },
        { status: 400 }
      );
    }
    if (webhookSecret && !webhookSecret.startsWith('whsec_')) {
      return NextResponse.json(
        { error: 'INVALID_KEY', message: 'Webhook Secret must start with whsec_.' },
        { status: 400 }
      );
    }

    next[target] = {
      ...cur,
      publishableKey,
      secretKey,
      webhookSecret,
      updatedAt,
    };

    if (body.activeMode === 'live' || body.activeMode === 'test') {
      if (next[body.activeMode].enabled) {
        next.activeMode = body.activeMode;
      }
    }
  }

  // Server-only storage for both Test and Live secrets
  await db.collection('secrets').doc('stripe').set(
    {
      activeMode: next.activeMode,
      test: next.test,
      live: next.live,
      updatedAt,
    },
    { merge: true }
  );

  // Mirror ONLY the active & enabled public publishable key + mode to config/app
  const activeSlot = next[next.activeMode];
  await db.collection('config').doc('app').set(
    {
      stripeMode: next.activeMode,
      stripeEnabled: activeSlot.enabled,
      stripePublishableKey: activeSlot.enabled ? activeSlot.publishableKey : '',
      updatedAt,
    },
    { merge: true }
  );

  return NextResponse.json({ ok: true, ...serializeConfig(next) });
}
