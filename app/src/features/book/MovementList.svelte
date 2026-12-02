<!-- Recent stock movements of one book. -->
<script lang="ts">
  import type { Movement } from '@librarie/shared';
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
        <span>{ro.book.movement[m.type]} ×{Math.abs(m.quantity)}</span>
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
  .meta,
  .none {
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
