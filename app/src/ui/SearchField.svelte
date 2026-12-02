<!-- Search input with a clear button. `value` is two-way bound. -->
<script lang="ts">
  interface Props {
    value: string;
    placeholder: string;
  }
  let { value = $bindable(), placeholder }: Props = $props();
</script>

<div class="field">
  <input type="search" bind:value {placeholder} aria-label={placeholder} enterkeyhint="search" />
</div>

<style>
  input {
    width: 100%;
    min-height: var(--tap);
    padding: 0 var(--space-4);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
  }
  input:focus {
    border-color: var(--color-primary);
    outline: none;
  }
</style>
