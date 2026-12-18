<!-- Who is logged in, Airtable usage gauge, admin refresh, install guide and log out. -->
<script lang="ts">
  import type { UsageInfo } from '@librarie/shared';
  import { fetchUsage, refreshFromAirtable } from '../../api/ops.api';
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { discardClosed, discardFailed } from '../../services/outbox.service';
  import Button from '../../ui/Button.svelte';
  import Card from '../../ui/Card.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { auth } from '../auth/auth.store.svelte';
  import ExportBooks from '../export/ExportBooks.svelte';
  import { sync } from '../sync/sync.store.svelte';
  import InstallGuide from './InstallGuide.svelte';

  let usage = $state<UsageInfo | null>(null);
  const ratio = $derived(usage ? usage.used / usage.limit : 0);

  $effect(() => {
    if (auth.isAdmin) fetchUsage().then((u) => (usage = u)).catch(() => (usage = null));
  });

  async function refresh() {
    try {
      await refreshFromAirtable();
      await sync.syncNow();
      showToast(ro.settings.refreshed);
      usage = await fetchUsage();
    } catch {
      showToast(ro.common.error);
    }
  }

  async function dropClosed() {
    if (window.confirm(ro.adders.dropAsk)) await discardClosed();
  }

  async function discard() {
    await discardFailed();
    void sync.syncNow();
  }
</script>

<div class="page">
  <h1>{ro.settings.title}</h1>
  <Card>
    <p class="row"><span>{ro.settings.user}</span><strong>{auth.user?.name} · {auth.user ? ro.settings.roles[auth.user.role] : ''}</strong></p>
  </Card>
  {#if usage}
    <Card>
      <h2>{ro.settings.usage}</h2>
      <progress value={usage.used} max={usage.limit}></progress>
      <p>{ro.settings.usageValue(usage.used, usage.limit)}</p>
      {#if ratio >= 0.8}<p class="warn">{ro.settings.usageWarn}</p>{/if}
    </Card>
  {/if}
  {#if sync.failed > 0}
    <Card>
      <p>{ro.settings.failedItems(sync.failed)}</p>
      <Button variant="danger" onclick={discard}>{ro.settings.discardFailed}</Button>
    </Card>
  {/if}
  {#if sync.closed > 0}
    <Card>
      <p>{ro.adders.waiting(sync.closed)}</p>
      <Button variant="danger" onclick={dropClosed}>{ro.settings.discardFailed}</Button>
    </Card>
  {/if}
  {#if auth.isAdmin}
    <Button full onclick={() => navigate('/confirm')}>{ro.review.title}</Button>
    <Button variant="secondary" full onclick={() => navigate('/history')}>{ro.review.historyTitle}</Button>
    <Button variant="secondary" full onclick={() => navigate('/report')}>{ro.settings.report}</Button>
    <Button variant="secondary" full onclick={() => navigate('/adders')}>{ro.adders.title}</Button>
    <ExportBooks />
    <Button variant="secondary" full onclick={refresh}>{ro.settings.refreshAirtable}</Button>
  {/if}
  <Button variant="secondary" full onclick={() => navigate('/qr')}>{ro.guest.qrTitle}</Button>
  <InstallGuide />
  <Button variant="danger" full onclick={() => auth.logout()}>{ro.settings.logout}</Button>
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .row {
    display: flex;
    justify-content: space-between;
    margin: 0;
  }
  progress {
    width: 100%;
    height: 14px;
  }
  .warn {
    color: var(--color-warning);
  }
</style>
