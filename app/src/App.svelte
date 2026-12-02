<!-- App shell: top bar, page outlet, bottom tab navigation, toasts and the scanner overlay. -->
<script lang="ts">
  import { route } from './app/router.svelte';
  import { ro } from './i18n/ro';
  import BookDetailPage from './features/book/BookDetailPage.svelte';
  import BookFormPage from './features/book-edit/BookFormPage.svelte';
  import CatalogPage from './features/catalog/CatalogPage.svelte';
  import { catalog } from './features/catalog/catalog.store.svelte';
  import { auth } from './features/auth/auth.store.svelte';
  import LoginPage from './features/auth/LoginPage.svelte';
  import InventoryPage from './features/inventory/InventoryPage.svelte';
  import { handleIsbn, scanner } from './features/scan/scanner.svelte';
  import ScannerOverlay from './features/scan/ScannerOverlay.svelte';
  import SettingsPage from './features/settings/SettingsPage.svelte';
  import SyncIndicator from './features/sync/SyncIndicator.svelte';
  import { sync } from './features/sync/sync.store.svelte';
  import Toast from './ui/Toast.svelte';

  let started = false;
  $effect(() => {
    if (auth.user && !started) {
      started = true;
      catalog.start();
      sync.start();
    }
  });

  const tabs = [
    { name: 'catalog', href: '#/catalog', icon: '📚', label: ro.nav.catalog },
    { name: 'inventory', href: '#/inventory', icon: '📊', label: ro.nav.inventory },
    { name: 'settings', href: '#/settings', icon: '⚙️', label: ro.nav.settings },
  ];
</script>

{#if !auth.user}
  <LoginPage />
{:else}
  <header class="top">
    <strong>{ro.appName}</strong>
    <SyncIndicator />
  </header>
  <main>
    {#if route.name === 'book'}<BookDetailPage />
    {:else if route.name === 'bookNew' || route.name === 'bookEdit'}<BookFormPage />
    {:else if route.name === 'inventory'}<InventoryPage />
    {:else if route.name === 'settings'}<SettingsPage />
    {:else}<CatalogPage />{/if}
  </main>
  <nav class="tabs">
    <a href={tabs[0]?.href} class:on={route.name === 'catalog'}><span>{tabs[0]?.icon}</span>{tabs[0]?.label}</a>
    <button type="button" class="scan" onclick={() => (scanner.open = true)}>
      <span>＋</span>{ro.nav.scan}
    </button>
    <a href={tabs[1]?.href} class:on={route.name === 'inventory'}><span>{tabs[1]?.icon}</span>{tabs[1]?.label}</a>
    <a href={tabs[2]?.href} class:on={route.name === 'settings'}><span>{tabs[2]?.icon}</span>{tabs[2]?.label}</a>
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
    grid-template-columns: repeat(4, 1fr);
    background: var(--color-surface);
    border-top: 1px solid var(--color-border);
  }
  .tabs a,
  .tabs button {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 2px;
    border: none;
    background: transparent;
    color: var(--color-muted);
    font-size: 0.75rem;
    text-decoration: none;
  }
  .tabs span {
    font-size: 1.4rem;
  }
  .tabs .on {
    color: var(--color-primary);
    font-weight: 700;
  }
  .scan {
    color: var(--color-primary);
    font-weight: 700;
  }
</style>
