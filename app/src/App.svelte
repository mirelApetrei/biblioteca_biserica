<!-- App shell: top bar, page outlet, bottom tab navigation, toasts and the scanner overlay. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { route } from './app/router.svelte';
  import { ro } from './i18n/ro';
  import AddersPage from './features/adders/AddersPage.svelte';
  import BookDetailPage from './features/book/BookDetailPage.svelte';
  import BookFormPage from './features/book-edit/BookFormPage.svelte';
  import CatalogPage from './features/catalog/CatalogPage.svelte';
  import { catalog } from './features/catalog/catalog.store.svelte';
  import { auth } from './features/auth/auth.store.svelte';
  import LoginPage from './features/auth/LoginPage.svelte';
  import GuestPage from './features/guest/GuestPage.svelte';
  import QrPage from './features/guest/QrPage.svelte';
  import InventoryPage from './features/inventory/InventoryPage.svelte';
  import ConflictCenter from './features/conflict/ConflictCenter.svelte';
  import { handleIsbn, scanner } from './features/scan/scanner.svelte';
  import ScannerOverlay from './features/scan/ScannerOverlay.svelte';
  import ReportPage from './features/report/ReportPage.svelte';
  import ConfirmPage from './features/review/ConfirmPage.svelte';
  import HistoryPage from './features/review/HistoryPage.svelte';
  import PendingBanner from './features/review/PendingBanner.svelte';
  import { review } from './features/review/review.store.svelte';
  import SellPage from './features/sell/SellPage.svelte';
  import SettingsPage from './features/settings/SettingsPage.svelte';
  import SyncIndicator from './features/sync/SyncIndicator.svelte';
  import { sync } from './features/sync/sync.store.svelte';
  import ThemeToggle from './ui/ThemeToggle.svelte';
  import Toast from './ui/Toast.svelte';

  let started = false;
  $effect(() => {
    if (auth.user && !started) {
      started = true;
      catalog.start();
      sync.start();
    }
  });

  // A different person signed in on this phone: forget the previous one's waiting sales, load theirs.
  const email = $derived(auth.user?.email);
  $effect(() => {
    const signedIn = email !== undefined;
    untrack(() => {
      review.reset();
      if (!signedIn) return;
      void auth.refresh();
      void review.refresh();
    });
  });

  const tabs = $derived([
    { name: 'catalog', href: '#/catalog', icon: '📚', label: ro.nav.catalog },
    ...(auth.canSell ? [{ name: 'sell', href: '#/sell', icon: '🛒', label: ro.nav.sell }] : []),
    { name: 'inventory', href: '#/inventory', icon: '📊', label: ro.nav.inventory },
    { name: 'settings', href: '#/settings', icon: '⚙️', label: ro.nav.settings },
  ]);
</script>

{#if route.name === 'guest' || route.name === 'guestBook'}
  <GuestPage />
{:else if !auth.user}
  <LoginPage />
{:else}
  <header class="top">
    <strong>{ro.appName}</strong>
    <div class="actions">
      <ThemeToggle />
      <SyncIndicator />
    </div>
  </header>
  <PendingBanner />
  {#if auth.canSell}<ConflictCenter />{/if}
  <main>
    {#if route.name === 'book'}<BookDetailPage />
    {:else if auth.canSell && route.name === 'sell'}<SellPage />
    {:else if auth.isAdmin && route.name === 'report'}<ReportPage />
    {:else if auth.canSell && route.name === 'confirm'}<ConfirmPage />
    {:else if auth.isAdmin && route.name === 'history'}<HistoryPage />
    {:else if auth.isAdmin && route.name === 'adders'}<AddersPage />
    {:else if (route.name === 'bookNew' && auth.canSell) || (route.name === 'bookEdit' && auth.isAdmin)}<BookFormPage />
    {:else if route.name === 'inventory'}<InventoryPage />
    {:else if route.name === 'qr'}<QrPage />
    {:else if route.name === 'settings'}<SettingsPage />
    {:else}<CatalogPage />{/if}
  </main>
  <nav class="tabs">
    {#each tabs as tab (tab.name)}
      <a href={tab.href} class:on={route.name === tab.name} class:main={tab.name === 'sell'}>
        <span>{tab.icon}</span>{tab.label}
      </a>
    {/each}
  </nav>
  <Toast />
  {#if scanner.open}
    <ScannerOverlay onisbn={handleIsbn} onclose={() => (scanner.open = false)} />
  {/if}
{/if}

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: calc(var(--safe-top) + var(--space-2)) var(--space-4) var(--space-2);
    background: var(--color-bg);
    border-bottom: 1px solid var(--color-border);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  main {
    max-width: 900px;
    margin: 0 auto;
    padding: var(--space-4) var(--space-4) calc(var(--nav-height) + var(--safe-bottom) + var(--space-6));
  }
  .tabs {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    height: calc(var(--nav-height) + var(--safe-bottom));
    padding-bottom: var(--safe-bottom);
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    background: var(--color-surface);
    border-top: 1px solid var(--color-border);
  }
  .tabs a {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 2px;
    color: var(--color-muted);
    font-size: 0.75rem;
    text-decoration: none;
  }
  .tabs span {
    font-size: 1.4rem;
  }
  .tabs .on {
    color: var(--color-primary-text);
    font-weight: 700;
  }
  .tabs .main {
    font-weight: 700;
  }
</style>
