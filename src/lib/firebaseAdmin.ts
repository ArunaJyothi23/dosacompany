import { cert, getApps, initializeApp, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;

function parseServiceAccount(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return JSON.parse(json) as Record<string, string>;
  } catch {
    return null;
  }
}

export function getAdminDb(): Firestore | null {
  if (getApps().length > 0) {
    return getFirestore(getApps()[0]);
  }
  const sa = parseServiceAccount();
  if (!sa) return null;
  adminApp = initializeApp({
    credential: cert(sa),
    projectId: sa.project_id || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'watan-restaurant',
  });
  return getFirestore(adminApp);
}
