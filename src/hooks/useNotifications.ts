import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  INTERACTION_CONSTRAINTS,
} from '../lib/firebase';
import type { VerdictNotification } from '../types';

function mapNotification(id: string, data: Record<string, unknown>): VerdictNotification {
  const rawCreatedAt = data.createdAt;
  const createdAt =
    rawCreatedAt instanceof Timestamp
      ? rawCreatedAt.toMillis()
      : typeof rawCreatedAt === 'number'
        ? rawCreatedAt
        : Date.now();

  return {
    id,
    recipientUid: typeof data.recipientUid === 'string' ? data.recipientUid : '',
    senderUid: typeof data.senderUid === 'string' ? data.senderUid : '',
    senderHandle: typeof data.senderHandle === 'string' ? data.senderHandle : '@viewer',
    type: data.type === 'comment' ? 'comment' : 'like',
    verdictCollection: data.verdictCollection === 'trailerVerdicts' ? 'trailerVerdicts' : 'verdicts',
    verdictId: typeof data.verdictId === 'string' ? data.verdictId : '',
    verdictSnippet: typeof data.verdictSnippet === 'string' ? data.verdictSnippet : '',
    commentText: typeof data.commentText === 'string' ? data.commentText : '',
    read: Boolean(data.read),
    createdAt,
  };
}

export function useNotifications(currentUserUid: string | null) {
  const [notifications, setNotifications] = useState<VerdictNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!currentUserUid) {
      setNotifications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', currentUserUid),
      limit(INTERACTION_CONSTRAINTS.notificationListLimit)
    );

    const unsubscribe = onSnapshot(
      notifQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((snap) => mapNotification(snap.id, snap.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt - a.createdAt);
        setNotifications(items);
        setIsLoading(false);
      },
      () => {
        // Silently degrade if user lacks access
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [currentUserUid]);

  const unreadCount = useMemo(
    () => notifications.reduce((count, n) => count + (n.read ? 0 : 1), 0),
    [notifications]
  );

  const markAsRead = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch {
      // Ignore transient write errors
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    const batch = writeBatch(db);
    unread.forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    });

    try {
      await batch.commit();
    } catch {
      // Ignore transient write errors
    }
  }, [notifications]);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch {
      // Ignore transient write errors
    }
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllRead,
    deleteNotification,
  };
}
