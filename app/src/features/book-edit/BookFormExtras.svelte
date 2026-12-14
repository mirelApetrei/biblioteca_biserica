<!-- Less common book fields, tucked away in a collapsible section. -->
<script lang="ts">
  import { LANGUAGES } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import type { BookFormState } from './book-form';

  let { form = $bindable() }: { form: BookFormState } = $props();
</script>

  <details>
  <summary>{ro.form.moreFields}</summary>
  <label>{ro.form.subtitle}<input bind:value={form.subtitle} /></label>
  <label>{ro.form.publisher}<input bind:value={form.publisher} /></label>
  <div class="two">
    <label>{ro.form.year}<input bind:value={form.year} inputmode="numeric" /></label>
    <label>{ro.form.pages}<input bind:value={form.pages} inputmode="numeric" /></label>
  </div>
  <label>{ro.form.language}
    <select bind:value={form.language}>
      {#each LANGUAGES as lang (lang)}<option value={lang}>{ro.form.languages[lang]}</option>{/each}
    </select>
  </label>
  <label>{ro.form.location}<input bind:value={form.location} /></label>
  <label>{ro.form.lowStockAt}<input bind:value={form.lowStockAt} inputmode="numeric" /></label>
  <label>{ro.form.description}<textarea rows="4" bind:value={form.description}></textarea></label>
</details>

<style>
  details,
  .two {
    display: grid;
    gap: var(--space-3);
  }
  .two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  summary {
    min-height: var(--tap);
    display: flex;
    align-items: center;
    font-weight: 700;
  }
  label {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  input,
  select,
  textarea {
    width: 100%;
    min-height: var(--tap);
    padding: var(--space-2) var(--space-3);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    font-weight: 400;
  }
</style>
