// Sync state: online/offline, how many changes wait in the outbox, and the sync routine.
import { liveQuery } from 'dexie';
import { db } from '../../db/db';
import { syncCatalog } from '../../services/catalog.service';
import { flushOutbox, reopenClosed } from '../../services/outbox.service';
import { auth } from '../auth/auth.store.svelte';
import { review } from '../review/review.store.svelte';

class SyncStore {
  online = $state(navigator.onLine);
  pending = $state(0);
  failed = $state(0);
  /** Books and copies kept on the phone until the admin allows adding again. */
  closed = $state(0);
  syncing = $state(false);

  /** Starts listeners. Call once after login. */
  start(): void {
    liveQuery(() => db.outbox.toArray()).subscribe((items) => {
      this.pending = items.filter((i) => i.status === 'pending').length;
      this.failed = items.filter((i) => i.status === 'failed').length;
      this.closed = items.filter((i) => i.status === 'closed').length;
    });
    const trigger = () => void this.syncNow();
    window.addEventListener('online', () => {
      this.online = true;
      trigger();
    });
    window.addEventListener('offline', () => (this.online = false));
    window.addEventListener('focus', trigger);
    document.addEventListener(
      'visibilitychange',
      () => document.visibilityState === 'visible' && trigger(),
    );
    setInterval(() => auth.tick(), 30_000);
    trigger();
  }

  /** Sends queued changes, then pulls the latest catalog. Safe to call at any time. */
  async syncNow(): Promise<void> {
    if (this.syncing || !auth.token || !navigator.onLine) return;
    this.syncing = true;
    try {
      await auth.refresh();
      if (auth.canAdd) await reopenClosed();
      const outcome = await flushOutbox();
      if (!outcome.stopped) await syncCatalog();
      await review.refresh();
    } catch {
      // Offline or server hiccup: the outbox keeps everything, we retry on the next trigger.
    } finally {
      this.syncing = false;
    }
  }
}

export const sync = new SyncStore();
