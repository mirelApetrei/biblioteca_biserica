<!-- Quick sale: scan (or search) one or more books, then one button records the whole sale. -->
<script lang="ts">
  import { type Book, currencyOf, formatMoney, formatTotal, type Payment } from '@librarie/shared';
  import { UNDO_WINDOW_MS } from '../../config';
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { recordSale, undoSale } from '../../services/sale.service';
  import { filterBooks } from '../../services/search';
  import Button from '../../ui/Button.svelte';
  import QtyStepper from '../../ui/QtyStepper.svelte';
  import SearchField from '../../ui/SearchField.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { auth } from '../auth/auth.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import CameraView from '../scan/CameraView.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import { cartItems, cartTotals, inCart } from './cart';
  import { cart } from './cart.store.svelte';
  import PaymentPicker from './PaymentPicker.svelte';

  let camera = $state(true);
  let visible = $state(document.visibilityState === 'visible');
  let message = $state<string>(ro.sell.quickHint);
  let unknownIsbn = $state('');
  let flash = $state(0);
  let query = $state('');
  let payment = $state<Payment>('Numerar');
  let busy = $state(false);
  let choices = $state<Book[]>([]);

  const items = $derived(cartItems(cart.lines, (id) => catalog.byId(id)));
  const totals = $derived(cartTotals(items));
  const matches = $derived(
    query.trim().length < 2
      ? []
      : filterBooks(catalog.books, { query, categoryId: null, status: 'all', sort: 'title' }).slice(0, 6),
  );

  function add(bookId: string, title: string) {
    cart.add(bookId);
    message = ro.sell.added(title);
    unknownIsbn = '';
    query = '';
    flash += 1;
    navigator.vibrate?.(60);
  }

  function scanned(isbn: string) {
    const found = catalog.books.filter((b) => b.isbn === isbn && b.active);
    unknownIsbn = '';
    // Several books may share an ISBN (for example the same Bible in other covers): ask which.
    if (found.length > 1) {
      choices = found;
      message = ro.sell.chooseOne;
      return;
    }
    const [book] = found;
    if (book) return pick(book);
    unknownIsbn = isbn;
    message = ro.sell.unknown(isbn);
  }

  function pick(book: Book) {
    choices = [];
    if (inCart(cart.lines, book.id)) {
      message = ro.sell.alreadyInCart(book.title);
      return;
    }
    add(book.id, book.title);
  }

  function cameraFailed() {
    camera = false;
    message = ro.scan.cameraDenied;
  }

  async function confirm() {
    if (busy || items.length === 0) return;
    busy = true;
    try {
      const copies = ro.report.copies(totals.copies);
      const ids = await recordSale(items, payment);
      cart.clear();
      payment = 'Numerar';
      message = ro.sell.quickHint;
      showToast(ro.sell.soldMany(copies), {
        actionLabel: ro.sell.undo,
        durationMs: UNDO_WINDOW_MS + 250,
        onAction: async () => (await undoSale(ids)) && showToast(ro.sell.undone),
        onExpire: () => void sync.syncNow(),
      });
    } catch {
      showToast(ro.common.error);
    } finally {
      busy = false;
    }
  }
</script>

<!-- iOS stops the camera in the background, so it is started again on return. -->
<svelte:document onvisibilitychange={() => (visible = document.visibilityState === 'visible')} />

<div class="page">
  <h1>{ro.sell.quickTitle}</h1>
  {#if camera}
    <div class="camera">
      {#if visible}<CameraView onisbn={scanned} onfail={cameraFailed} />{/if}
      <div class="frame" aria-hidden="true"></div>
      {#key flash}{#if flash > 0}<div class="flash" aria-hidden="true"></div>{/if}{/key}
    </div>
  {:else}
    <Button variant="secondary" full onclick={() => (camera = true)}>{ro.sell.startCamera}</Button>
  {/if}
  <p class="message" class:warn={unknownIsbn !== ''} role="status">{message}</p>
  {#if choices.length > 0}
    <ul class="matches">
      {#each choices as book (book.id)}
        <li>
          <button type="button" onclick={() => pick(book)}>
            <span><strong>{book.title}</strong><small>{book.subtitle || formatMoney(book.price, currencyOf(book))}</small></span>
            <span class="plus" aria-hidden="true">＋</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if unknownIsbn && auth.canAdd}
    <Button variant="secondary" full onclick={() => navigate(`/add?isbn=${unknownIsbn}`)}>{ro.sell.addUnknown}</Button>
  {/if}

  <SearchField bind:value={query} placeholder={ro.sell.search} />
  {#if matches.length > 0}
    <ul class="matches">
      {#each matches as book (book.id)}
        <li>
          <button type="button" onclick={() => add(book.id, book.title)}>
            <span><strong>{book.title}</strong><small>{book.authors.join(', ')}</small></span>
            <span class="plus" aria-hidden="true">＋</span>
          </button>
        </li>
      {/each}
    </ul>
  {:else if query.trim().length >= 2}
    <p class="muted">{ro.sell.noMatch}</p>
  {/if}

  {#if items.length === 0}
    <p class="muted">{ro.sell.cartEmpty}</p>
  {:else}
    <ul class="cart">
      {#each items as { book, quantity } (book.id)}
        <li>
          <div>
            <strong>{book.title}</strong>
            <small class:warn={quantity > book.stock}>
              {formatMoney(book.price * quantity, currencyOf(book))} · {ro.sell.overStock(book.stock)}
            </small>
            <button type="button" class="remove" onclick={() => cart.remove(book.id)}>{ro.sell.remove}</button>
          </div>
          <QtyStepper bind:value={() => quantity, (n) => cart.setQuantity(book.id, n)} label={`${ro.sell.quantity}: ${book.title}`} />
        </li>
      {/each}
    </ul>
    <PaymentPicker bind:value={payment} />
    <div class="confirm">
      <Button full disabled={busy} onclick={confirm}>
        {ro.sell.confirm(ro.report.copies(totals.copies), formatTotal(totals.total))}
      </Button>
    </div>
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-3);
  }
  h1,
  p {
    margin: 0;
  }
  .camera {
    position: relative;
    height: 24vh;
    min-height: 160px;
    overflow: hidden;
    border-radius: var(--radius-lg);
    background: #000;
  }
  .frame {
    position: absolute;
    inset: 25% 12%;
    border: 3px solid #fff;
    border-radius: var(--radius-md);
  }
  .flash {
    position: absolute;
    inset: 0;
    background: #22c55e;
    opacity: 0;
    animation: flash 0.5s;
  }
  @keyframes flash {
    from {
      opacity: 0.7;
    }
  }
  .message {
    font-weight: 600;
  }
  .warn {
    color: var(--color-warning);
  }
  .muted,
  small {
    color: var(--color-muted);
  }
  small {
    display: block;
    font-size: var(--text-sm);
  }
  small.warn {
    color: var(--color-warning);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
  .matches button,
  .cart li {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    text-align: left;
  }
  .matches button {
    min-height: var(--tap);
  }
  .plus {
    color: var(--color-primary-text);
    font-size: 1.5rem;
  }
  /* Always visible above the tab bar, however long the basket is. */
  .confirm {
    position: sticky;
    bottom: calc(var(--nav-height) + var(--safe-bottom));
    padding: var(--space-2) 0;
    background: var(--color-bg);
  }
  .remove {
    min-height: 36px;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--color-danger);
  }
</style>
