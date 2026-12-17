<script lang="ts">
  import { untrack } from 'svelte';
  import { type Book, findDuplicates } from '@librarie/shared';
  import { ApiError } from '../../api/http';
  import { navigate, route } from '../../app/router.svelte';
  import { findAllByIsbn } from '../../db/books.repo';
  import { ro } from '../../i18n/ro';
  import { newId } from '../../lib/uuid';
  import { editBook, queueNewBook } from '../../services/book.service';
  import { noPhotos, uploadCovers } from '../../services/cover.service';
  import { resolveIsbn } from '../../services/isbn.service';
  import { recordMovement } from '../../services/sale.service';
  import Button from '../../ui/Button.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import Spinner from '../../ui/Spinner.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { auth } from '../auth/auth.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import { applyLookup, emptyForm, type FormErrors, formFromBook, formLikeBook } from './book-form';
  import { validateEdit, validateNew } from './book-validate';
  import { lastCurrency, rememberCurrency } from './currency-preference';
  import BookForm from './BookForm.svelte';
  import DuplicateSheet from './DuplicateSheet.svelte';
  import { stockChange } from './duplicates';

  const editing = $derived(route.name === 'bookEdit');
  const source = $derived(editing ? catalog.byId(route.params.id ?? '') : undefined);

  let form = $state(emptyForm(lastCurrency()));
  let errors = $state<FormErrors>({});
  let photos = $state(noPhotos());
  let busy = $state(false);
  let notice = $state('');
  let conflict = $state(false);
  let baseModifiedAt = $state<string | undefined>();
  let initialized = false;
  // Checked once: a permission that ends while typing must not throw the form away.
  const closed = untrack(() => !auth.canAdd);

  // "Already in the catalog?" question: after a scan, or before saving a new book.
  let matches = $state<Book[]>([]);
  let askOpen = $state(false);
  let askedOnSave = false;
  /** The person said it is a different book: do not ask again for this form. */
  let confirmedDifferent = false;

  $effect(() => {
    if (initialized || closed) return;
    if (editing) {
      if (!source) return;
      initialized = true;
      form = formFromBook(source);
      baseModifiedAt = source.modifiedAt;
    } else {
      initialized = true;
      const isbn = route.query.isbn;
      if (isbn) void prefill(isbn);
    }
  });

  async function prefill(isbn: string) {
    form.isbn = isbn;
    const known = await findAllByIsbn(isbn);
    if (known.length > 0) {
      matches = known;
      askedOnSave = false;
      askOpen = true;
      return;
    }
    notice = ro.form.lookingUp;
    const found = await resolveIsbn(isbn);
    if (found?.remote?.found) {
      form = applyLookup(form, found.remote.data, found.remote.source);
      notice = ro.form.lookupFound(found.remote.source ?? '');
    } else {
      notice = ro.form.lookupNotFound;
    }
  }

  /** Same book: only its count changes (a restock, or a correction when lowering it). */
  async function changeCount(book: Book, delta: number) {
    const change = stockChange(delta);
    if (!change || busy) return;
    busy = true;
    await recordMovement(book, change);
    busy = false;
    askOpen = false;
    showToast(ro.dup.saved(book.title, book.stock + delta));
    void sync.syncNow();
    navigate(`/book/${book.id}`);
  }

  /** A different book: after a scan, start from a copy of the similar one; on save, save it. */
  function different() {
    askOpen = false;
    confirmedDifferent = true;
    if (askedOnSave) return void saveNew();
    const [like] = matches;
    if (like) form = { ...formLikeBook(like), isbn: form.isbn, currency: like.currency ?? form.currency };
    notice = ro.form.sameIsbnHint;
  }

  async function attachCovers() {
    const urls = await uploadCovers(photos);
    if (urls.failed) showToast(ro.form.photoFailed);
    form = { ...form, ...urls.urls };
  }

  /** Runs a save action with the shared busy/error handling. */
  async function guarded(action: () => Promise<void>) {
    busy = true;
    try {
      await attachCovers();
      await action();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) conflict = true;
      else showToast(ro.common.error);
    } finally {
      busy = false;
    }
  }

  async function saveNew() {
    const check = validateNew(form, newId());
    errors = check.errors ?? {};
    if (!check.value) return;
    const body = check.value;
    if (!confirmedDifferent) {
      const similar = findDuplicates(catalog.books, body);
      if (similar.length > 0) {
        matches = similar;
        askedOnSave = true;
        askOpen = true;
        return;
      }
    }
    await guarded(async () => {
      const { coverFrontUrl, coverBackUrl, inside1Url, inside2Url } = form;
      await queueNewBook({ ...body, coverFrontUrl, coverBackUrl, inside1Url, inside2Url, allowSameIsbn: confirmedDifferent });
      rememberCurrency(body.currency);
      showToast(sync.online ? ro.form.saved : ro.form.savedQueued);
      void sync.syncNow();
      navigate('/catalog');
    });
  }

  async function saveEdit(overwrite: boolean) {
    const check = validateEdit(form, overwrite ? undefined : baseModifiedAt);
    errors = check.errors ?? {};
    if (!check.value || !source) return;
    const id = source.id;
    await guarded(async () => {
      const patch = validateEdit(form, overwrite ? undefined : baseModifiedAt).value;
      if (patch) await editBook(id, patch);
      showToast(ro.form.updated);
      navigate(`/book/${id}`);
    });
  }

  const save = () => (editing ? saveEdit(false) : saveNew());
</script>

{#if closed}
  <EmptyState title={ro.adders.closedTitle} hint={ro.adders.closedHint} />
{:else}
<div class="page">
  <h1>{editing ? ro.form.editTitle : ro.form.newTitle}</h1>
  {#if notice}<p class="notice">{notice}{#if notice === ro.form.lookingUp} <Spinner />{/if}</p>{/if}
  {#if conflict}
    <p class="error" role="alert">{ro.form.conflict}</p>
    <Button variant="danger" onclick={() => saveEdit(true)}>{ro.form.overwrite}</Button>
  {/if}
  <BookForm bind:form bind:photos {errors} categories={catalog.categories} showStock={!editing} {busy} onsubmit={save} />
  <DuplicateSheet open={askOpen} {matches} {busy} canLower={auth.isAdmin} onsame={changeCount} ondifferent={different} onclose={() => (askOpen = false)} />
</div>
{/if}

<style>
  .page {
    display: grid;
    gap: var(--space-3);
  }
  .notice {
    margin: 0;
    color: var(--color-muted);
  }
  .error {
    margin: 0;
    color: var(--color-danger);
  }
</style>
