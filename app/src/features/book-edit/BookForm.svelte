<!-- The book form. All state is owned by the page; this component only displays and edits it. -->
<script lang="ts">
  import type { Category } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import type { BookFormState, FormErrors } from './book-form';
  import BookFormExtras from './BookFormExtras.svelte';
  import CoverPicker from './CoverPicker.svelte';

  interface Props {
    form: BookFormState;
    errors: FormErrors;
    categories: Category[];
    showStock: boolean;
    front: File | null;
    back: File | null;
    busy: boolean;
    onsubmit: () => void;
  }
  let { form = $bindable(), errors, categories, showStock, front = $bindable(), back = $bindable(), busy, onsubmit }: Props = $props();
</script>

<form
  onsubmit={(e) => {
    e.preventDefault();
    onsubmit();
  }}
>
  <div class="covers">
    <CoverPicker label={ro.form.coverFront} existingUrl={form.coverFrontUrl} bind:file={front} />
    <CoverPicker label={ro.form.coverBack} existingUrl={form.coverBackUrl} bind:file={back} />
  </div>

  <label>{ro.form.title}
    <input bind:value={form.title} aria-invalid={!!errors.title} />
    {#if errors.title}<small>{errors.title}</small>{/if}
  </label>
  <label>{ro.form.authors}<input bind:value={form.authors} /></label>
  <label>{ro.form.isbn}
    <input bind:value={form.isbn} inputmode="numeric" aria-invalid={!!errors.isbn} />
    {#if errors.isbn}<small>{errors.isbn}</small>{/if}
  </label>
  <div class="two">
    <label>{ro.form.price}
      <input bind:value={form.price} inputmode="decimal" aria-invalid={!!errors.price} />
      {#if errors.price}<small>{errors.price}</small>{/if}
    </label>
    {#if showStock}
      <label>{ro.form.stock}
        <input bind:value={form.stock} inputmode="numeric" aria-invalid={!!errors.stock} />
      </label>
    {/if}
  </div>
  <label>{ro.form.category}
    <select bind:value={form.categoryId}>
      <option value="">{ro.form.noCategory}</option>
      {#each categories as category (category.id)}<option value={category.id}>{category.name}</option>{/each}
    </select>
  </label>
  <BookFormExtras bind:form />

  <Button type="submit" full disabled={busy}>{ro.common.save}</Button>
</form>

<style>
  form {
    display: grid;
    gap: var(--space-3);
  }
  .covers,
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  label {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  input,
  select {
    min-height: var(--tap);
    padding: var(--space-2) var(--space-3);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    font-weight: 400;
  }
  input[aria-invalid='true'] {
    border-color: var(--color-danger);
  }
  small {
    color: var(--color-danger);
    font-weight: 400;
  }
</style>
