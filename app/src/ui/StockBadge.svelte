<!-- Colored pill: În stoc / Stoc redus / Epuizat (plus a warning when stock is negative). -->
<script lang="ts">
  import { needsReview, stockStatus } from '@librarie/shared';
  import { ro } from '../i18n/ro';

  let { stock, lowStockAt }: { stock: number; lowStockAt: number } = $props();
  const status = $derived(stockStatus(stock, lowStockAt));
</script>

<span class="badge {status}">
  {ro.stock[status]}: {stock}
</span>
{#if needsReview(stock)}
  <span class="badge review">{ro.stock.review}</span>
{/if}

<style>
  .badge {
    display: inline-block;
    white-space: nowrap;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .ok {
    background: var(--color-success-bg);
    color: var(--color-success);
  }
  .low {
    background: var(--color-warning-bg);
    color: var(--color-warning);
  }
  .out,
  .review {
    background: var(--color-danger-bg);
    color: var(--color-danger);
  }
</style>
