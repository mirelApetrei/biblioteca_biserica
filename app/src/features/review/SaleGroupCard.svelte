<!-- One person's sales on one day: who, how many, how much, and the list of books. -->
<script lang="ts">
  import { formatMoney, formatTotal, type SaleGroup } from '@librarie/shared';
  import type { Snippet } from 'svelte';
  import { ro } from '../../i18n/ro';

  interface Props {
    group: SaleGroup;
    status: 'Pending' | 'Confirmed';
    line?: Snippet<[SaleGroup['lines'][number]]>;
    children?: Snippet;
  }
  let { group, status, line, children }: Props = $props();
</script>

<section class="group" class:pending={status === 'Pending'}>
  <header>
    <span class="tag">{ro.review.status[status]}</span>
    <h2>{group.staffName}</h2>
    <p>{ro.review.summary(ro.review.day(group.day), group.copies, formatTotal(group.total))}</p>
  </header>
  <table>
    <tbody>
      {#each group.lines as l (l.id)}
        <tr>
          <td>{l.title}</td>
          <td class="num">× {l.quantity}</td>
          <td class="num">{formatMoney(l.amount, l.currency)}</td>
          {#if line}<td class="num">{@render line(l)}</td>{/if}
        </tr>
      {/each}
    </tbody>
  </table>
  {@render children?.()}
</section>

<style>
  .group {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-left: 6px solid var(--color-success);
    border-radius: var(--radius-md);
    background: var(--color-surface);
  }
  .group.pending {
    border-left-color: var(--color-warning);
    background: var(--color-warning-bg);
  }
  header {
    display: grid;
    gap: var(--space-1);
  }
  h2,
  p {
    margin: 0;
  }
  p {
    color: var(--color-muted);
  }
  .tag {
    justify-self: start;
    padding: 2px var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--color-success-bg);
    color: var(--color-success);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .pending .tag {
    background: var(--color-warning);
    color: var(--color-bg);
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  td {
    padding: var(--space-2) var(--space-1);
    border-top: 1px solid var(--color-border);
    vertical-align: middle;
  }
  .num {
    text-align: right;
    white-space: nowrap;
  }
</style>
