import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultFirebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
};

const databaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID || defaultFirebaseConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  databaseId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const VERDICT_CONSTRAINTS = {
  handleMinLength: 2,
  handleMaxLength: 32,
  handlePattern: /^@[a-zA-Z0-9._-]+$/,
  bodyMinLength: 1,
  bodyMaxLength: 1000,
  wishlistMaxLength: 240,
  metaMaxLength: 40,
  tagMaxLength: 24,
  listLimit: 50,
} as const;

export const INTERACTION_CONSTRAINTS = {
  commentMinLength: 1,
  commentMaxLength: 400,
  commentListLimit: 50,
  notificationSnippetMaxLength: 120,
  notificationCommentMaxLength: 300,
  notificationListLimit: 40,
} as const;

export function buildPublicHandle(user: User): string {
  const raw =
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    'viewer';
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, VERDICT_CONSTRAINTS.handleMaxLength - 1);
  const safe = cleaned.length >= 1 ? cleaned : 'viewer';
  return `@${safe}`;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getReadableFirestoreError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);
  let detail = raw;

  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      detail = parsed.error;
    }
  } catch {
    // Message is already plain text
  }

  const lower = detail.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Permission denied by Firestore security rules. Please make sure you are signed in with a verified Google account.';
  }
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Database daily quota exceeded. Please try again after the quota resets.';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'Network error: unable to reach Firestore. Check your connection and try again.';
  }
  if (lower.includes('failed-precondition') || lower.includes('index')) {
    return 'Firestore index is still building or missing for this query. Please check the Firebase console.';
  }
  if (lower.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before finishing.';
  }
  if (lower.includes('unauthorized-domain')) {
    return 'This domain is not authorized for Google sign-in yet. Add your Vercel domain in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  return fallback;
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

async function testConnection(): Promise<void> {
  const missingConfig =
    !firebaseConfig.apiKey ||
    !firebaseConfig.projectId ||
    !firebaseConfig.appId ||
    !databaseId;

  if (missingConfig) {
    console.error('Please check your Firebase configuration.');
    return;
  }

  try {
    await getDocFromServer(doc(db, 'polls', 'doom_vs_thor'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isBrowserOffline =
      typeof navigator !== 'undefined' && navigator.onLine === false;

    if (!isBrowserOffline && message.includes('the client is offline')) {
      console.warn('Firestore connection temporarily offline during startup; live listeners will retry automatically.');
    }
  }
}

void testConnection();
