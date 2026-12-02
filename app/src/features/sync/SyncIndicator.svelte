<!-- Small status pill in the top bar: Sincronizat / 3 în așteptare / Offline. -->
<script lang="ts">
  import { ro } from '../../i18n/ro';
  import { sync } from './sync.store.svelte';

  const label = $derived(
    !sync.online ? ro.sync.offline : sync.syncing ? ro.sync.syncing : sync.pending > 0 ? ro.sync.pending(sync.pending) : ro.sync.synced,
  );
  const tone = $derived(!sync.online ? 'off' : sync.pending > 0 ? 'wait' : 'ok');
</script>

<button class="pill {tone}" type="button" onclick={() => sync.syncNow()} title={ro.sync.refresh}>
  <span class="dot"></span>{label}
</button>

<style>
  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 36px;
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: 999px;
    background: var(--color-surface);
    font-size: var(--text-sm);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--color-success);
  }
  .wait .dot {
    background: var(--color-warning);
  }
  .off .dot {
    background: var(--color-danger);
  }
</style>
