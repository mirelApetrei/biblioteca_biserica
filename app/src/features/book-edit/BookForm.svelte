<!-- The book form. All state is owned by the page; this component only displays and edits it. -->
<script lang="ts">
  import { type Category, CURRENCIES, CURRENCY_LABELS } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import type { BookFormState, FormErrors } from './book-form';
  import BookFormExtras from './BookFormExtras.svelte';
  import CoverPicker from './CoverPicker.svelte';
  import type { PhotoFiles } from '../../services/cover.service';

  interface Props {
    form: BookFormState;
    errors: FormErrors;
    categories: Category[];
    showStock: boolean;
    photos: PhotoFiles;
    busy: boolean;
    onsubmit: () => void;
  }
  let { form = $bindable(), errors, categories, showStock, photos = $bindable(), busy, onsubmit }: Props = $props();
</script>

<form
  onsubmit={(e) => {
    e.preventDefault();
    onsubmit();
  }}
>
  <div class="covers">
    <CoverPicker label={ro.form.coverFront} existingUrl={form.coverFrontUrl} bind:file={photos.coverFrontUrl} />
    <CoverPicker label={ro.form.coverBack} existingUrl={form.coverBackUrl} bind:file={photos.coverBackUrl} />
  </div>
  <details class="inside" open={!!(form.inside1Url || form.inside2Url)}>
    <summary>{ro.form.insidePhotos}</summary>
    <div class="covers">
      <CoverPicker label={ro.form.inside1} existingUrl={form.inside1Url} bind:file={photos.inside1Url} />
      <CoverPicker label={ro.form.inside2} existingUrl={form.inside2Url} bind:file={photos.inside2Url} />
    </div>
  </details>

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
    <div class="price">
      <label>{ro.form.price}
        <input bind:value={form.price} inputmode="decimal" aria-invalid={!!errors.price} />
      </label>
      <div class="currency" role="group" aria-label={ro.form.currency}>
        {#each CURRENCIES as option (option)}
          <button type="button" class:on={form.currency === option} aria-pressed={form.currency === option} aria-label={ro.form.currencies[option]} onclick={() => (form.currency = option)}>
            {CURRENCY_LABELS[option]}
          </button>
        {/each}
      </div>
      {#if errors.price}<small>{errors.price}</small>{/if}
    </div>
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
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
  .two {
    align-items: start;
  }
  .inside summary {
    min-height: var(--tap);
    display: flex;
    align-items: center;
    font-weight: 600;
    cursor: pointer;
  }
  .inside .covers {
    margin-top: var(--space-2);
  }
  .price {
    display: grid;
    gap: var(--space-2);
  }
  .currency {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .currency button {
    min-height: var(--tap);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-2);
  }
  .currency .on {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-primary-contrast);
    font-weight: 700;
  }
  label {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  input,
  select {
    width: 100%;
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
