import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { getStripeCredentials, maskSecret } from '@/lib/stripeConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const creds = await getStripeCredentials();
  return NextResponse.json({
    mode: creds.mode,
    publishableKey: creds.publishableKey,
    hasSecretKey: Boolean(creds.secretKey),
    secretKeyMasked: maskSecret(creds.secretKey),
    hasWebhookSecret: Boolean(creds.webhookSecret),
    webhookSecretMasked: maskSecret(creds.webhookSecret),
    source: creds.source,
    updatedAt: creds.updatedAt ?? null,
  });
}

interface UpdateStripeBody {
  mode?: 'test' | 'live';
  publishableKey?: string;
  secretKey?: string;
  webhookSecret?: string;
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

  const existing = await getStripeCredentials();

  const publishableKey =
    typeof body.publishableKey === 'string' && body.publishableKey.trim()
      ? body.publishableKey.trim()
      : existing.publishableKey;
  const secretKey =
    typeof body.secretKey === 'string' && body.secretKey.trim()
      ? body.secretKey.trim()
      : existing.secretKey;
  const webhookSecret =
    typeof body.webhookSecret === 'string' && body.webhookSecret.trim()
      ? body.webhookSecret.trim()
      : existing.webhookSecret;

  if (publishableKey && !/^pk_(test|live)_/.test(publishableKey)) {
    return NextResponse.json(
      { error: 'INVALID_KEY', message: 'Publishable Key must start with pk_test_ or pk_live_.' },
      { status: 400 }
    );
  }
  if (secretKey && !/^sk_(test|live)_/.test(secretKey)) {
    return NextResponse.json(
      { error: 'INVALID_KEY', message: 'Secret Key must start with sk_test_ or sk_live_.' },
      { status: 400 }
    );
  }
  if (webhookSecret && !webhookSecret.startsWith('whsec_')) {
    return NextResponse.json(
      { error: 'INVALID_KEY', message: 'Webhook Secret must start with whsec_.' },
      { status: 400 }
    );
  }

  const mode: 'test' | 'live' =
    body.mode === 'live' || secretKey.startsWith('sk_live_') || publishableKey.startsWith('pk_live_')
      ? 'live'
      : 'test';

  if (publishableKey && secretKey) {
    const pubLive = publishableKey.startsWith('pk_live_');
    const secLive = secretKey.startsWith('sk_live_');
    if (pubLive !== secLive) {
      return NextResponse.json(
        { error: 'KEY_MISMATCH', message: 'Publishable Key and Secret Key must both be Test or both be Live.' },
        { status: 400 }
      );
    }
  }

  const updatedAt = new Date().toISOString();

  // Server-only collection: secretKey & webhookSecret are never exposed in public config/app
  await db.collection('secrets').doc('stripe').set(
    {
      mode,
      publishableKey,
      secretKey,
      webhookSecret,
      updatedAt,
    },
    { merge: true }
  );

  // Mirror ONLY the public publishable key & mode to config/app so mobile/web clients can read it
  await db.collection('config').doc('app').set(
    {
      stripeMode: mode,
      stripePublishableKey: publishableKey,
      updatedAt,
    },
    { merge: true }
  );

  return NextResponse.json({
    ok: true,
    mode,
    publishableKey,
    hasSecretKey: Boolean(secretKey),
    secretKeyMasked: maskSecret(secretKey),
    hasWebhookSecret: Boolean(webhookSecret),
    webhookSecretMasked: maskSecret(webhookSecret),
    source: 'firestore',
    updatedAt,
  });
}
