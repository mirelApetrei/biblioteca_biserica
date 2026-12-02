<!-- Login: pick your name, type the PIN. -->
<script lang="ts">
  import { ApiError, NetworkError } from '../../api/http';
  import { fetchStaffNames } from '../../api/auth.api';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import Spinner from '../../ui/Spinner.svelte';
  import { auth } from './auth.store.svelte';

  let names = $state<string[]>([]);
  let name = $state('');
  let pin = $state('');
  let error = $state('');
  let loading = $state(true);
  let busy = $state(false);

  $effect(() => {
    fetchStaffNames()
      .then((list) => {
        names = list;
        name = list[0] ?? '';
        if (list.length === 0) error = ro.auth.noStaff;
      })
      .catch(() => (error = ro.auth.needInternet))
      .finally(() => (loading = false));
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    error = '';
    try {
      await auth.login(name, pin);
    } catch (e) {
      if (e instanceof NetworkError) error = ro.auth.needInternet;
      else if (e instanceof ApiError && e.status === 429) error = ro.auth.locked;
      else if (e instanceof ApiError && e.status === 401) error = ro.auth.wrongCredentials;
      else error = ro.common.error;
      pin = '';
    } finally {
      busy = false;
    }
  }
</script>

<main>
  <h1>{ro.appName}</h1>
  <p class="sub">{ro.auth.title}</p>
  {#if loading}
    <Spinner />
  {:else}
    <form onsubmit={submit}>
      <label>
        {ro.auth.chooseName}
        <select bind:value={name} disabled={names.length === 0}>
          {#each names as option (option)}<option>{option}</option>{/each}
        </select>
      </label>
      <label>
        {ro.auth.pin}
        <input type="password" inputmode="numeric" autocomplete="current-password" bind:value={pin} />
      </label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <Button type="submit" full disabled={busy || !name || pin.length < 6}>{ro.auth.login}</Button>
    </form>
  {/if}
</main>

<style>
  main {
    max-width: 380px;
    margin: 0 auto;
    padding: calc(var(--safe-top) + var(--space-6)) var(--space-4);
    display: grid;
    gap: var(--space-4);
  }
  .sub {
    margin: 0;
    color: var(--color-muted);
  }
  form {
    display: grid;
    gap: var(--space-4);
  }
  label {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  select,
  input {
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
  }
  .error {
    margin: 0;
    color: var(--color-danger);
  }
</style>
