<!-- The QR code for church members: show it, download the poster or send the link. -->
<script lang="ts">
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { saveFile } from '../../lib/save-file';
  import Button from '../../ui/Button.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { PDF_TYPE } from '../export/pdf';

  // The same address as in app/scripts/make-qr.mjs, which draws the code.
  const LINK = 'https://mirelapetrei.github.io/biblioteca_biserica/#/carti';
  const base = import.meta.env.BASE_URL;

  // Loaded in advance: phones open the share menu only right after a tap.
  const poster = fetch(`${base}qr/afis.pdf`).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);

  async function download() {
    const bytes = await poster;
    if (bytes) await saveFile(new Uint8Array(bytes), 'PhilaBooks-afis-QR.pdf', PDF_TYPE);
    else showToast(ro.common.offlineAction);
  }

  async function share() {
    try {
      if (navigator.share) return await navigator.share({ url: LINK });
      await navigator.clipboard.writeText(LINK);
      showToast(ro.guest.copied);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) showToast(ro.common.error);
    }
  }
</script>

<div class="page">
  <button class="back" type="button" onclick={() => navigate('/settings')}>← {ro.settings.title}</button>
  <h1>{ro.guest.qrTitle}</h1>
  <p>{ro.guest.qrHint}</p>
  <img src="{base}qr/catalog.svg" alt={ro.guest.qrTitle} />
  <Button full onclick={download}>{ro.guest.poster}</Button>
  <Button variant="secondary" full onclick={share}>{ro.guest.share}</Button>
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .back {
    justify-self: start;
    min-height: var(--tap);
    border: none;
    background: transparent;
    color: var(--color-primary-text);
    font-weight: 600;
  }
  p {
    margin: 0;
    color: var(--color-muted);
  }
  /* Always dark on white, in both themes: cameras need it. */
  img {
    justify-self: center;
    width: min(100%, 280px);
    padding: var(--space-4);
    border-radius: 18px;
    background: #fff;
    box-shadow: var(--shadow-card);
  }
</style>
