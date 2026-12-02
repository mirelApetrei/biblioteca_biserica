<!-- Dashboard: totals, low stock list and today's sales (server history + still-queued sales). -->
<script lang="ts">
  import type { MovementInput } from '@librarie/shared';
  import { fetchMovements } from '../../api/movements.api';
  import { navigate } from '../../app/router.svelte';
  import { db } from '../../db/db';
  import { ro } from '../../i18n/ro';
  import { formatMoney } from '../../lib/money';
  import Card from '../../ui/Card.svelte';
  import StockBadge from '../../ui/StockBadge.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { inventoryTotals, lowStockBooks, type SaleLike, salesToday } from './inventory.selectors';

  const totals = $derived(inventoryTotals(catalog.books));
  const low = $derived(lowStockBooks(catalog.books));
  let sales = $state<SaleLike[]>([]);
  const today = $derived(salesToday(sales, new Date()));

  $effect(() => {
    (async () => {
      const server = await fetchMovements().catch(() => []);
      const known = new Set(server.map((m) => m.clientRequestId));
      const queued = (await db.outbox.where('kind').equals('movement').toArray())
        .map((i) => i.payload as MovementInput)
        .filter((m) => !known.has(m.clientRequestId));
      sales = [...server, ...queued].map((m) => ({ ...m, unitPrice: m.unitPrice }));
    })();
  });
</script>

<div class="page">
  <h1>{ro.inventory.title}</h1>
  <div class="tiles">
    <Card><span class="num">{totals.titles}</span><span class="cap">{ro.inventory.titles}</span></Card>
    <Card><span class="num">{totals.copies}</span><span class="cap">{ro.inventory.copies}</span></Card>
    <Card><span class="num">{formatMoney(totals.value)}</span><span class="cap">{ro.inventory.value}</span></Card>
  </div>
  <Card>
    <h2>{ro.inventory.today}</h2>
    <p class="today">{ro.inventory.todayCount(today.copies)} · <strong>{formatMoney(today.revenue)}</strong></p>
  </Card>
  <h2>{ro.inventory.lowList}</h2>
  {#if low.length === 0}
    <p class="muted">{ro.inventory.allGood}</p>
  {:else}
    <ul>
      {#each low as book (book.id)}
        <li>
          <button type="button" onclick={() => navigate(`/book/${book.id}`)}>
            <span>{book.title}</span>
            <StockBadge stock={book.stock} lowStockAt={book.lowStockAt} />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: var(--space-3);
  }
  .num {
    display: block;
    font-size: var(--text-lg);
    font-weight: 700;
  }
  .cap,
  .muted {
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
  .today {
    margin: var(--space-2) 0 0;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
  li button {
    width: 100%;
    min-height: var(--tap);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    text-align: left;
  }
</style>
