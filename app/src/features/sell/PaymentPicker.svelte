<!-- Payment method: three large buttons. `value` is two-way bound. -->
<script lang="ts">
  import { PAYMENTS, type Payment } from '@librarie/shared';
  import { ro } from '../../i18n/ro';

  let { value = $bindable() }: { value: Payment } = $props();
</script>

<div class="payments" role="group" aria-label={ro.sell.payment}>
  {#each PAYMENTS as option (option)}
    <button type="button" class:on={value === option} aria-pressed={value === option} onclick={() => (value = option)}>
      {ro.sell.payments[option]}
    </button>
  {/each}
</div>

<style>
  .payments {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }
  button {
    min-height: var(--tap);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-2);
  }
  .on {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-primary-contrast);
    font-weight: 700;
  }
</style>
