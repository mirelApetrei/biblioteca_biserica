<!-- "This book is already in the catalog": same book (change its count) or a different one. -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import BookCover from '../../ui/BookCover.svelte';
  import BottomSheet from '../../ui/BottomSheet.svelte';
  import Button from '../../ui/Button.svelte';
  import QtyStepper from '../../ui/QtyStepper.svelte';

  interface Props {
    open: boolean;
    matches: Book[];
    busy: boolean;
    /** Librarians may only add copies; lowering the count is a correction (admin). */
    canLower: boolean;
    onsame: (book: Book, delta: number) => void;
    ondifferent: () => void;
    onclose: () => void;
  }
  let { open, matches, busy, canLower, onsame, ondifferent, onclose }: Props = $props();

  let chosenId = $state('');
  let counting = $state(false);
  let delta = $state(1);
  const change = $derived(canLower ? ro.dup.change : ro.dup.add);
  const chosen = $derived(matches.find((b) => b.id === chosenId));

  $effect(() => {
    if (open) {
      chosenId = matches[0]?.id ?? '';
      counting = false;
      delta = 1;
    }
  });
</script>

<BottomSheet {open} title={ro.dup.title} {onclose}>
  <p class="hint">{matches.length > 1 ? ro.dup.many : ro.dup.one}</p>
  <ul>
    {#each matches as book (book.id)}
      <li>
        <button type="button" class:on={book.id === chosenId} aria-pressed={book.id === chosenId} onclick={() => (chosenId = book.id)}>
          <span class="thumb"><BookCover url={book.coverFrontUrl} title={book.title} thumb /></span>
          <span class="text">
            <strong>{book.title}</strong>
            {#if book.subtitle}<small>{book.subtitle}</small>{/if}
            <small>{ro.dup.inStock(book.stock)}{book.addedBy ? ` · ${ro.dup.addedBy(book.addedBy)}` : ''}</small>
          </span>
        </button>
      </li>
    {/each}
  </ul>
  {#if !counting}
    <p class="question">{ro.dup.question}</p>
    <Button full onclick={() => (counting = true)}>{ro.dup.same}</Button>
    <Button full variant="secondary" onclick={ondifferent}>{ro.dup.different}</Button>
  {:else if chosen}
    <div class="row">
      <span>{change}</span>
      <QtyStepper bind:value={delta} min={canLower ? -999 : 1} label={change} />
    </div>
    <p class="hint">{ro.dup.result(chosen.stock, chosen.stock + delta)}</p>
    <Button full disabled={busy || delta === 0} onclick={() => onsame(chosen, delta)}>{ro.common.confirm}</Button>
  {/if}
</BottomSheet>

<style>
  ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li button {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    width: 100%;
    padding: var(--space-2);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    text-align: left;
  }
  li button.on {
    border-color: var(--color-primary);
  }
  .thumb {
    width: 48px;
    flex: none;
  }
  .text {
    display: grid;
    gap: 2px;
  }
  small,
  .hint {
    margin: 0;
    color: var(--color-muted);
  }
  .question {
    margin: 0;
    font-weight: 600;
  }
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
  }
</style>
