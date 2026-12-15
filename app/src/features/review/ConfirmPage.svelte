<!-- Sales waiting for confirmation. The admin confirms or cancels; a librarian sees their own. -->
<script lang="ts">
  import { groupSales } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { auth } from '../auth/auth.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import { review } from './review.store.svelte';
  import SaleGroupCard from './SaleGroupCard.svelte';

  const groups = $derived(
    groupSales(review.pending, (id) => catalog.byId(id)?.title ?? ro.review.deletedBook),
  );
  let busy = $state(false);

  $effect(() => {
    void review.refresh();
  });

  async function decide(action: () => Promise<void>, done: string) {
    if (busy) return;
    busy = true;
    try {
      await action();
      showToast(done);
      void sync.syncNow();
    } catch {
      showToast(ro.common.offlineAction);
    } finally {
      busy = false;
    }
  }

  const confirmAll = (ids: string[]) => decide(() => review.confirm(ids), ro.review.confirmed);

  function cancelOne(id: string, title: string) {
    if (!window.confirm(ro.review.cancelAsk(title))) return;
    void decide(() => review.cancel([id]), ro.review.cancelled);
  }
</script>

<div class="page">
  <h1>{ro.review.title}</h1>
  {#if !auth.isAdmin}<p class="muted">{ro.review.staffHint}</p>{/if}
  {#if groups.length === 0}
    <EmptyState title={review.loaded ? ro.review.none : ro.common.loading} />
  {:else}
    {#each groups as group (group.day + group.staffName)}
      <SaleGroupCard {group} status="Pending">
        {#snippet line(l)}
          {#if auth.isAdmin}
            <button type="button" class="cancel" disabled={busy} onclick={() => cancelOne(l.id, l.title)}>{ro.review.cancel}</button>
          {/if}
        {/snippet}
        {#if auth.isAdmin}
          <Button full disabled={busy} onclick={() => confirmAll(group.lines.map((l) => l.id))}>
            {ro.review.confirm(group.copies)}
          </Button>
        {/if}
      </SaleGroupCard>
    {/each}
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  h1,
  .muted {
    margin: 0;
  }
  .muted {
    color: var(--color-muted);
  }
  .cancel {
    border: 0;
    background: none;
    color: var(--color-danger);
    font-weight: 600;
    padding: var(--space-2);
  }
</style>
