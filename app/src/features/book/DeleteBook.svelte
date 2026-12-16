<!-- Admin: delete a book for good, after a clear warning. -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import { ApiError } from '../../api/http';
  import { navigate } from '../../app/router.svelte';
  import { isTempId } from '../../db/db';
  import { ro } from '../../i18n/ro';
  import { removeBook } from '../../services/book.service';
  import BottomSheet from '../../ui/BottomSheet.svelte';
  import Button from '../../ui/Button.svelte';
  import { showToast } from '../../ui/toast.store.svelte';

  let { book }: { book: Book } = $props();
  let open = $state(false);
  let busy = $state(false);

  async function confirm() {
    if (busy) return;
    busy = true;
    const { id, title } = book;
    try {
      await removeBook(id);
      showToast(ro.remove.done(title));
      navigate('/catalog');
    } catch (e) {
      const pending = e instanceof ApiError && e.code === 'pending_sales';
      showToast(pending ? ro.remove.pendingSales : e instanceof ApiError ? ro.common.error : ro.common.offlineAction);
      open = false;
    } finally {
      busy = false;
    }
  }
</script>

<!-- A book still on its way to the server has no record to delete yet. -->
{#if !isTempId(book.id)}
  <Button variant="danger" full onclick={() => (open = true)}>{ro.remove.button}</Button>
  <BottomSheet {open} title={ro.remove.title} onclose={() => (open = false)}>
    <p><strong>{book.title}</strong></p>
    {#if book.stock > 0}<p class="warn">{ro.remove.stock(book.stock)}</p>{/if}
    <p>{ro.remove.warning}</p>
    <Button variant="danger" full disabled={busy} onclick={confirm}>{ro.remove.confirm}</Button>
    <Button variant="secondary" full disabled={busy} onclick={() => (open = false)}>{ro.remove.keep}</Button>
  </BottomSheet>
{/if}

<style>
  p {
    margin: 0;
  }
  .warn {
    color: var(--color-warning);
    font-weight: 600;
  }
</style>
