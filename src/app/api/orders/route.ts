import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/orders?id=... or ?userId=...
 * Reads live order status directly from Firestore via firebase-admin so mobile
 * OrderTracker & MyOrders always receive live updates even with custom userIds.
 */
export async function GET(req: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'ADMIN_DB_NOT_CONFIGURED' }, { status: 503 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id')?.trim();
  const userId = searchParams.get('userId')?.trim();

  try {
    if (id) {
      const snap = await db.collection('orders').doc(id).get();
      if (!snap.exists) {
        return NextResponse.json({ exists: false, order: null });
      }
      return NextResponse.json({ exists: true, order: { id: snap.id, ...snap.data() } });
    }
    if (userId) {
      const snap = await db.collection('orders').where('userId', '==', userId).get();
      const orders = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ca = (a as { createdAt?: string }).createdAt || '';
          const cb = (b as { createdAt?: string }).createdAt || '';
          return cb.localeCompare(ca);
        });
      return NextResponse.json({ orders });
    }
    return NextResponse.json({ error: 'MISSING_PARAM', message: 'Provide id or userId.' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch orders.';
    return NextResponse.json({ error: 'FIRESTORE_ERROR', message }, { status: 500 });
  }
}

/**
 * Server-side order creation endpoint for the mobile app (D:\watan-app).
 * Allows placing orders in Firestore even when client Firestore rules restrict direct writes.
 */
export async function POST(req: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'ADMIN_DB_NOT_CONFIGURED' }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid JSON body.' }, { status: 400 });
  }

  const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `ord-${Date.now()}`;
  const now = new Date().toISOString();

  const orderDoc = {
    ...body,
    id,
    source: body.source || 'mobile',
    status: body.status || 'placed',
    paymentStatus: body.paymentStatus || 'pending',
    locationId: body.locationId || body.branchId || 'southall',
    branchId: body.branchId || body.locationId || 'southall',
    type: body.type || body.orderType || 'collection',
    orderType: body.orderType || body.type || 'collection',
    createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
    updatedAt: now,
  };

  try {
    await db.collection('orders').doc(id).set(orderDoc, { merge: true });
    return NextResponse.json({ ok: true, id, order: orderDoc });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create order.';
    return NextResponse.json({ error: 'FIRESTORE_ERROR', message }, { status: 500 });
  }
}
