<!-- Bottom sheet for selling, restocking or correcting stock. Sale = quantity + payment + Confirm. -->
<script lang="ts">
  import { currencyOf, formatMoney, type Book, type MovementType, type Payment } from '@librarie/shared';
  import { UNDO_WINDOW_MS } from '../../config';
  import { ro } from '../../i18n/ro';
  import { recordMovement, undoMovement } from '../../services/sale.service';
  import BottomSheet from '../../ui/BottomSheet.svelte';
  import Button from '../../ui/Button.svelte';
  import QtyStepper from '../../ui/QtyStepper.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import PaymentPicker from './PaymentPicker.svelte';

  interface Props {
    book: Book;
    mode: MovementType | null;
    onclose: () => void;
  }
  let { book, mode, onclose }: Props = $props();

  let quantity = $state(1);
  let payment = $state<Payment>('Numerar');
  let busy = $state(false);

  const titles = { Sale: ro.sell.titleSale, Restock: ro.sell.titleRestock, Adjustment: ro.sell.titleAdjust };

  $effect(() => {
    if (mode) {
      quantity = 1;
      payment = 'Numerar';
    }
  });

  async function confirm() {
    if (!mode || busy || quantity === 0) return;
    busy = true;
    const type = mode;
    const id = await recordMovement(book, { type, quantity, payment });
    busy = false;
    onclose();
    if (type === 'Sale') {
      showToast(ro.sell.sold(book.title), {
        actionLabel: ro.sell.undo,
        durationMs: UNDO_WINDOW_MS + 250,
        onAction: async () => (await undoMovement(id)) && showToast(ro.sell.undone),
        onExpire: () => void sync.syncNow(),
      });
    } else {
      showToast(type === 'Restock' ? ro.sell.restocked(book.title) : ro.sell.adjusted(book.title));
      void sync.syncNow();
    }
  }
</script>

<BottomSheet open={mode !== null} title={mode ? `${titles[mode]}: ${book.title}` : ''} {onclose}>
  <div class="row">
    <span>{ro.sell.quantity}</span>
    <QtyStepper bind:value={quantity} min={mode === 'Adjustment' ? -999 : 1} label={ro.sell.quantity} />
  </div>
  {#if mode === 'Adjustment'}<p class="hint">{ro.sell.adjustHint}</p>{/if}
  {#if mode === 'Sale'}
    <PaymentPicker bind:value={payment} />
    <p class="total">{ro.sell.total}: <strong>{formatMoney(book.price * quantity, currencyOf(book))}</strong></p>
  {/if}
  <Button full disabled={busy || quantity === 0} onclick={confirm}>{ro.common.confirm}</Button>
</BottomSheet>

<style>
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
  }
  .total,
  .hint {
    margin: 0;
    color: var(--color-muted);
  }
  .total {
    font-size: var(--text-lg);
    color: var(--color-text);
  }
</style>
