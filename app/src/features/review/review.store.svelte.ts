// Sales waiting for the admin's confirmation, and the short messages that follow a decision.
import type { Movement } from '@librarie/shared';
import { cancelSales, confirmSales, fetchPendingSales, takeNotices } from '../../api/sales.api';
import { showToast } from '../../ui/toast.store.svelte';
import { auth } from '../auth/auth.store.svelte';

class ReviewStore {
  /** The admin sees everyone's; a librarian only their own. */
  pending = $state<Movement[]>([]);
  loaded = $state(false);

  /** Forgets everything (another person signed in). */
  reset(): void {
    this.pending = [];
    this.loaded = false;
  }

  /** Reloads the waiting sales and shows new messages. Quietly does nothing offline. */
  async refresh(): Promise<void> {
    if (!auth.canSell || !navigator.onLine) return;
    try {
      this.pending = await fetchPendingSales();
      this.loaded = true;
      for (const notice of await takeNotices()) showToast(notice.text, { durationMs: 8000 });
    } catch {
      // Offline or server hiccup: try again on the next sync.
    }
  }

  async confirm(ids: string[]): Promise<void> {
    await confirmSales(ids);
    await this.refresh();
  }

  async cancel(ids: string[]): Promise<void> {
    await cancelSales(ids);
    await this.refresh();
  }
}

export const review = new ReviewStore();
