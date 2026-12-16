<!-- "Somebody else has just added this too": a banner, and the question what to keep. -->
<script lang="ts">
  import type { CreateBookInput, MovementInput } from '@librarie/shared';
  import { liveQuery } from 'dexie';
  import type { OutboxItem } from '../../db/db';
  import { ro } from '../../i18n/ro';
  import { type ConflictChoice, isBookConflict, listConflicts, resolveConflict } from '../../services/conflict.service';
  import BookCover from '../../ui/BookCover.svelte';
  import BottomSheet from '../../ui/BottomSheet.svelte';
  import Button from '../../ui/Button.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { sync } from '../sync/sync.store.svelte';

  let items = $state<OutboxItem[]>([]);
  /** Questions put off with ✕; the banner brings them back. */
  let later = $state<string[]>([]);
  let busy = $state(false);

  $effect(() => {
    const subscription = liveQuery(listConflicts).subscribe((rows) => (items = rows));
    return () => subscription.unsubscribe();
  });

  const current = $derived(items.find((i) => !later.includes(i.id)));
  const existing = $derived(
    current && (current.conflict?.existing ?? catalog.byId((current.payload as MovementInput).bookId)),
  );
  const isBook = $derived(current !== undefined && isBookConflict(current));
  const mine = $derived(
    !current ? 0 : isBook ? (current.payload as CreateBookInput).stock : (current.payload as MovementInput).quantity,
  );
  const time = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { timeStyle: 'short' });

  async function answer(choice: ConflictChoice) {
    if (!current || busy) return;
    busy = true;
    try {
      await resolveConflict(current.id, choice);
      showToast(ro.conflict.done[choice]);
      void sync.syncNow();
    } catch {
      showToast(ro.common.error);
    } finally {
      busy = false;
    }
  }
</script>

{#if items.length > 0 && !current}
  <button type="button" class="banner" onclick={() => (later = [])}>⚠️ {ro.conflict.banner(items.length)}</button>
{/if}

<BottomSheet open={current !== undefined} title={ro.conflict.title} onclose={() => current && (later = [...later, current.id])}>
  {#if current}
    <div class="book">
      <span class="thumb"><BookCover url={existing?.coverFrontUrl ?? ''} title={existing?.title ?? ''} thumb /></span>
      <div>
        <strong>{existing?.title ?? ro.review.deletedBook}</strong>
        {#if existing?.subtitle}<small>{existing.subtitle}</small>{/if}
        {#if isBook}
          <small>{ro.conflict.bookBy(existing?.addedBy ?? '', existing?.stock ?? 0)}</small>
        {:else if current.conflict?.other}
          {@const other = current.conflict.other}
          <small>{ro.conflict.restockBy(other.staffName, other.quantity, time(other.occurredAt))}</small>
        {/if}
      </div>
    </div>
    <p>{isBook ? ro.conflict.mineBook((current.payload as CreateBookInput).title, mine) : ro.conflict.mineRestock(mine)}</p>
    <p class="question">{ro.conflict.question}</p>
    <Button full disabled={busy} onclick={() => answer('overlap')}>{ro.conflict.overlap}</Button>
    {#if mine > 0}
      <Button full variant="secondary" disabled={busy} onclick={() => answer('merge')}>{ro.conflict.merge(mine)}</Button>
    {/if}
    {#if isBook}
      <Button full variant="secondary" disabled={busy} onclick={() => answer('separate')}>{ro.conflict.separate}</Button>
    {/if}
  {/if}
</BottomSheet>

<style>
  .banner {
    width: 100%;
    min-height: var(--tap);
    padding: var(--space-2) var(--space-4);
    border: 0;
    border-bottom: 2px solid var(--color-warning);
    background: var(--color-warning-bg);
    color: var(--color-warning);
    font-weight: 700;
    text-align: left;
  }
  .book {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }
  .book div {
    display: grid;
    gap: 2px;
  }
  .thumb {
    width: 48px;
    flex: none;
  }
  small {
    color: var(--color-muted);
  }
  p {
    margin: 0;
  }
  .question {
    font-weight: 600;
  }
</style>
