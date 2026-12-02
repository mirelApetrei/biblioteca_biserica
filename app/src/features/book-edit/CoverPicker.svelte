<!-- Take or choose a cover photo. Uses the phone's own camera app (no permission prompts). -->
<script lang="ts">
  import { ro } from '../../i18n/ro';
  import BookCover from '../../ui/BookCover.svelte';

  interface Props {
    label: string;
    existingUrl: string;
    file: File | null;
  }
  let { label, existingUrl, file = $bindable() }: Props = $props();
  let preview = $state('');

  $effect(() => {
    if (!file) {
      preview = '';
      return;
    }
    const url = URL.createObjectURL(file);
    preview = url;
    return () => URL.revokeObjectURL(url);
  });
</script>

<div class="picker">
  <span class="label">{label}</span>
  <div class="thumb">
    {#if preview}
      <img src={preview} alt={label} />
    {:else}
      <BookCover url={existingUrl} title={label} />
    {/if}
  </div>
  <label class="take">
    {file || existingUrl ? ro.form.changePhoto : ro.form.takePhoto}
    <input
      type="file"
      accept="image/*"
      capture="environment"
      onchange={(e) => (file = e.currentTarget.files?.[0] ?? null)}
    />
  </label>
</div>

<style>
  .picker {
    display: grid;
    gap: var(--space-2);
    justify-items: center;
  }
  .label {
    font-weight: 600;
  }
  .thumb {
    width: 100%;
    max-width: 140px;
  }
  img {
    width: 100%;
    aspect-ratio: 2 / 3;
    object-fit: cover;
    border-radius: var(--radius-sm);
  }
  .take {
    display: grid;
    place-items: center;
    min-height: var(--tap);
    padding: 0 var(--space-4);
    border: 2px dashed var(--color-border);
    border-radius: var(--radius-md);
    text-align: center;
    cursor: pointer;
  }
  input {
    display: none;
  }
</style>
