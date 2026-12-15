<!-- Recent stock movements of one book. -->
<script lang="ts">
  import { type Movement, saleStatus } from '@librarie/shared';
  import { auth } from '../auth/auth.store.svelte';
  import { ro } from '../../i18n/ro';

  let { movements }: { movements: Movement[] } = $props();
  const when = (iso: string) => new Date(iso).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' });
</script>

{#if movements.length === 0}
  <p class="none">{ro.book.noHistory}</p>
{:else}
  <ul>
    {#each movements as m (m.clientRequestId)}
      <li>
        <span class:cancelled={m.type === 'Sale' && saleStatus(m) === 'Cancelled'}>
          {ro.book.movement[m.type]} ×{Math.abs(m.quantity)}
          {#if auth.canSell && m.type === 'Sale' && saleStatus(m) !== 'Confirmed'}
            <span class="tag" class:wait={saleStatus(m) === 'Pending'}>{ro.review.status[saleStatus(m)]}</span>
          {/if}
        </span>
        <span class="meta">{when(m.occurredAt)} · {m.staffName}</span>
      </li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--color-border);
  }
  .tag {
    margin-left: var(--space-1);
    padding: 1px var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--color-danger-bg);
    color: var(--color-danger);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .tag.wait {
    background: var(--color-warning-bg);
    color: var(--color-warning);
  }
  .cancelled {
    text-decoration: line-through;
    text-decoration-color: var(--color-muted);
  }
  .meta,
  .none {
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
