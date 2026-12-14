<!-- Full-screen camera overlay (not a route, so the page underneath keeps its state). -->
<script lang="ts">
  import { toIsbn13 } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import CameraView from './CameraView.svelte';

  let { onisbn, onclose }: { onisbn: (isbn: string) => void; onclose: () => void } = $props();

  let message = $state<string>(ro.scan.hint);
  let typed = $state('');

  let done = false;

  $effect(() => {
    const hide = () => document.visibilityState === 'hidden' && onclose();
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  });

  /** One book per scan here, even if the camera sees a second barcode while closing. */
  function found(isbn: string) {
    if (done) return;
    done = true;
    onisbn(isbn);
  }

  function submitTyped(event: SubmitEvent) {
    event.preventDefault();
    const isbn = toIsbn13(typed);
    if (isbn) found(isbn);
    else message = ro.scan.notIsbn;
  }
</script>

<div class="overlay" role="dialog" aria-modal="true" aria-label={ro.scan.title}>
  <CameraView onisbn={found} onfail={() => (message = ro.scan.cameraDenied)} />
  <div class="frame" aria-hidden="true"></div>
  <div class="panel">
    <h2>{ro.scan.title}</h2>
    <p>{message}</p>
    <form onsubmit={submitTyped}>
      <input bind:value={typed} inputmode="numeric" placeholder={ro.scan.manual} aria-label={ro.scan.manual} />
      <Button type="submit" variant="secondary">{ro.scan.go}</Button>
    </form>
    <Button variant="ghost" onclick={onclose}>{ro.common.close}</Button>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: #000;
    color: #fff;
  }
  .frame {
    position: absolute;
    top: 22%;
    left: 8%;
    right: 8%;
    height: 22%;
    border: 3px solid #fff;
    border-radius: var(--radius-md);
    box-shadow: 0 0 0 100vmax rgb(0 0 0 / 35%);
  }
  .panel {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-4) calc(var(--space-4) + var(--safe-bottom));
    background: rgb(0 0 0 / 70%);
  }
  p {
    margin: 0;
  }
  form {
    display: flex;
    gap: var(--space-2);
  }
  input {
    flex: 1;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border-radius: var(--radius-md);
    border: none;
  }
  .panel :global(.ghost) {
    color: #fff;
  }
</style>
