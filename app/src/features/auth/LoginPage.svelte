<!-- Login in two steps: type your email, then the 6-digit code that arrives by email. -->
<script lang="ts">
  import { requestCode } from '../../api/auth.api';
  import { ApiError, NetworkError } from '../../api/http';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import { auth } from './auth.store.svelte';
  import { clearPending, loadPending, savePending } from './pending-login';

  const RESEND_SECONDS = 60;
  const pending = loadPending();

  let email = $state(pending?.email ?? '');
  let requestedAt = $state(pending?.requestedAt ?? 0);
  let code = $state('');
  let error = $state('');
  let busy = $state(false);
  let now = $state(Date.now());

  const step = $derived(requestedAt > 0 ? 'code' : 'email');
  const wait = $derived(Math.max(0, Math.ceil(RESEND_SECONDS - (now - requestedAt) / 1000)));

  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });

  function explain(e: unknown): string {
    if (e instanceof NetworkError) return ro.auth.needInternet;
    if (!(e instanceof ApiError)) return ro.common.error;
    if (e.status === 400) return step === 'email' ? ro.auth.badEmail : ro.auth.badCode;
    if (e.status === 401) return ro.auth.badCode;
    if (e.status === 429) return ro.auth.locked;
    return e.code === 'email_failed' ? ro.auth.emailFailed : ro.common.error;
  }

  async function guarded(action: () => Promise<void>) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await action();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  const send = () =>
    guarded(async () => {
      await requestCode(email);
      code = '';
      now = Date.now();
      requestedAt = now;
      savePending({ email, requestedAt });
    });

  const enter = () =>
    guarded(async () => {
      try {
        await auth.login(email, code);
        clearPending();
      } catch (e) {
        code = '';
        throw e;
      }
    });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void (step === 'email' ? send() : enter());
  }

  /** Keeps digits only and logs in by itself once all six are there. */
  function typed(event: Event & { currentTarget: HTMLInputElement }) {
    code = event.currentTarget.value.replace(/\D/g, '').slice(0, 6);
    event.currentTarget.value = code;
    if (code.length === 6) void enter();
  }

  function restart() {
    clearPending();
    requestedAt = 0;
    code = '';
    error = '';
  }
</script>

<main>
  <h1>{ro.appName}</h1>
  <p class="sub">{step === 'email' ? ro.auth.title : ro.auth.codeSent(email)}</p>
  <form onsubmit={submit}>
    {#if step === 'email'}
      <label>
        {ro.auth.email}
        <input type="email" autocomplete="email" autocapitalize="none" required bind:value={email} />
      </label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <Button type="submit" full disabled={busy || !email}>{ro.auth.sendCode}</Button>
    {:else}
      <label>
        {ro.auth.code}
        <input class="code" type="text" inputmode="numeric" autocomplete="one-time-code" value={code} oninput={typed} />
      </label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <Button type="submit" full disabled={busy || code.length < 6}>{ro.auth.login}</Button>
      <Button variant="secondary" full disabled={busy || wait > 0} onclick={send}>
        {wait > 0 ? ro.auth.resendIn(wait) : ro.auth.resend}
      </Button>
      <Button variant="ghost" full onclick={restart}>{ro.auth.changeEmail}</Button>
    {/if}
  </form>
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
    overflow-wrap: anywhere; /* long email addresses */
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
  input {
    width: 100%;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 2px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
  }
  .code {
    font-size: 1.6rem;
    letter-spacing: 0.4em;
    text-align: center;
  }
  .error {
    margin: 0;
    color: var(--color-danger);
  }
</style>
