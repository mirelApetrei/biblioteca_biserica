<!-- Quantity control with big − and + buttons. `value` is two-way bound. -->
<script lang="ts">
  interface Props {
    value: number;
    min?: number;
    max?: number;
    label: string;
  }
  let { value = $bindable(), min = 1, max = 999, label }: Props = $props();
</script>

<div class="stepper" role="group" aria-label={label}>
  <button type="button" aria-label="−" disabled={value <= min} onclick={() => (value -= 1)}>−</button>
  <output>{value}</output>
  <button type="button" aria-label="+" disabled={value >= max} onclick={() => (value += 1)}>+</button>
</div>

<style>
  .stepper {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
  }
  button {
    --press: 0.88;
    width: var(--tap);
    height: var(--tap);
    border-radius: 50%;
    border: 2px solid var(--color-border);
    background: var(--color-surface-2);
    font-size: 1.5rem;
  }
  button:disabled {
    opacity: 0.4;
  }
  output {
    min-width: 2.5ch;
    text-align: center;
    font-size: var(--text-lg);
    font-weight: 700;
  }
</style>
