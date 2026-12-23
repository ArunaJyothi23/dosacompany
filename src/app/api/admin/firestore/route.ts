import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_COLLECTIONS = new Set([
  'locations',
  'menu',
  'config',
  'promos',
  'notifications',
  'orders',
  'drivers',
]);

export async function GET(req: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'ADMIN_DB_NOT_CONFIGURED' }, { status: 503 });
  }
  const { searchParams } = new URL(req.url);
  const col = searchParams.get('collection') || '';
  const docId = searchParams.get('docId') || '';

  if (!ALLOWED_COLLECTIONS.has(col)) {
    return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid collection.' }, { status: 400 });
  }

  try {
    if (docId) {
      const snap = await db.collection(col).doc(docId).get();
      return NextResponse.json({ exists: snap.exists, data: snap.exists ? { id: snap.id, ...snap.data() } : null });
    }
    const snap = await db.collection(col).get();
    const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json({ docs });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firestore admin read failed.';
    return NextResponse.json({ error: 'FIRESTORE_ERROR', message }, { status: 500 });
  }
}

interface Body {
  action: 'set' | 'delete' | 'batchSet';
  collection?: string;
  docId?: string;
  data?: Record<string, unknown>;
  items?: { collection: string; docId: string; data: Record<string, unknown> }[];
}

export async function POST(req: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json(
      { error: 'ADMIN_DB_NOT_CONFIGURED', message: 'FIREBASE_SERVICE_ACCOUNT_JSON is not set in .env.' },
      { status: 503 }
    );
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid JSON body.' }, { status: 400 });
  }

  try {
    if (body.action === 'set') {
      if (!body.collection || !body.docId || !ALLOWED_COLLECTIONS.has(body.collection) || !body.data) {
        return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid collection, docId, or data.' }, { status: 400 });
      }
      await db.collection(body.collection).doc(body.docId).set(body.data, { merge: true });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'delete') {
      if (!body.collection || !body.docId || !ALLOWED_COLLECTIONS.has(body.collection)) {
        return NextResponse.json({ error: 'BAD_REQUEST', message: 'Invalid collection or docId.' }, { status: 400 });
      }
      await db.collection(body.collection).doc(body.docId).delete();
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'batchSet') {
      const list = body.items ?? [];
      if (list.length === 0) {
        return NextResponse.json({ ok: true, count: 0 });
      }
      // Firestore batches support up to 500 writes
      const chunkSize = 400;
      for (let i = 0; i < list.length; i += chunkSize) {
        const batch = db.batch();
        const slice = list.slice(i, i + chunkSize);
        for (const item of slice) {
          if (!ALLOWED_COLLECTIONS.has(item.collection) || !item.docId) continue;
          batch.set(db.collection(item.collection).doc(item.docId), item.data, { merge: true });
        }
        await batch.commit();
      }
      return NextResponse.json({ ok: true, count: list.length });
    }

    return NextResponse.json({ error: 'BAD_ACTION', message: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firestore admin write failed.';
    return NextResponse.json({ error: 'FIRESTORE_ERROR', message }, { status: 500 });
  }
}
