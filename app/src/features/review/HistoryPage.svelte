<!-- Confirmed sales, per person and day: what was sold, when, by whom and for how much. -->
<script lang="ts">
  import { groupSales, type Movement, saleStatus } from '@librarie/shared';
  import { fetchMovements } from '../../api/movements.api';
  import { ro } from '../../i18n/ro';
  import EmptyState from '../../ui/EmptyState.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import SaleGroupCard from './SaleGroupCard.svelte';

  let sales = $state<Movement[] | null>(null);
  const groups = $derived(
    groupSales(sales ?? [], (id) => catalog.byId(id)?.title ?? ro.review.deletedBook),
  );

  $effect(() => {
    fetchMovements()
      .then((all) => (sales = all.filter((m) => m.type === 'Sale' && saleStatus(m) === 'Confirmed')))
      .catch(() => (sales = []));
  });
</script>

<div class="page">
  <h1>{ro.review.historyTitle}</h1>
  <p class="muted">{ro.review.historyHint}</p>
  {#if sales === null}
    <EmptyState title={ro.common.loading} />
  {:else if groups.length === 0}
    <EmptyState title={ro.review.historyNone} />
  {:else}
    {#each groups as group (group.day + group.staffName)}
      <SaleGroupCard {group} status="Confirmed" />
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
</style>
