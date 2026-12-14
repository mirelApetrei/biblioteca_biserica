<!-- Add a new book (scan result or manual) or edit an existing one. -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import { ApiError } from '../../api/http';
  import { navigate, route } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { newId } from '../../lib/uuid';
  import { editBook, queueNewBook } from '../../services/book.service';
  import { uploadCovers } from '../../services/cover.service';
  import { resolveIsbn } from '../../services/isbn.service';
  import Button from '../../ui/Button.svelte';
  import Spinner from '../../ui/Spinner.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import { applyLookup, emptyForm, type FormErrors, formFromBook } from './book-form';
  import { validateEdit, validateNew } from './book-validate';
  import { lastCurrency, rememberCurrency } from './currency-preference';
  import BookForm from './BookForm.svelte';

  const editing = $derived(route.name === 'bookEdit');
  const source = $derived(editing ? catalog.byId(route.params.id ?? '') : undefined);

  let form = $state(emptyForm(lastCurrency()));
  let errors = $state<FormErrors>({});
  let front = $state<File | null>(null);
  let back = $state<File | null>(null);
  let busy = $state(false);
  let notice = $state('');
  let existing = $state<Book | null>(null);
  let conflict = $state(false);
  let baseModifiedAt = $state<string | undefined>();
  let initialized = false;

  $effect(() => {
    if (initialized) return;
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
    notice = ro.form.lookingUp;
    const found = await resolveIsbn(isbn);
    existing = found?.existing ?? null;
    if (found?.remote?.found) {
      form = applyLookup(form, found.remote.data, found.remote.source);
      notice = ro.form.lookupFound(found.remote.source ?? '');
    } else {
      notice = existing ? ro.form.duplicate : ro.form.lookupNotFound;
    }
  }

  async function attachCovers() {
    const urls = await uploadCovers(front, back);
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
    await guarded(async () => {
      await queueNewBook({ ...body, coverFrontUrl: form.coverFrontUrl, coverBackUrl: form.coverBackUrl });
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

<div class="page">
  <h1>{editing ? ro.form.editTitle : ro.form.newTitle}</h1>
  {#if notice}<p class="notice">{notice}{#if notice === ro.form.lookingUp} <Spinner />{/if}</p>{/if}
  {#if existing}
    <Button variant="secondary" full onclick={() => navigate(`/book/${existing?.id}`)}>{ro.form.duplicate} {ro.book.restock}</Button>
  {/if}
  {#if conflict}
    <p class="error" role="alert">{ro.form.conflict}</p>
    <Button variant="danger" onclick={() => saveEdit(true)}>{ro.form.overwrite}</Button>
  {/if}
  <BookForm bind:form bind:front bind:back {errors} categories={catalog.categories} showStock={!editing} {busy} onsubmit={save} />
</div>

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
