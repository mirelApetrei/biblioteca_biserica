<!-- Orange strip under the top bar while sales wait for the admin (not shown to read-only users). -->
<script lang="ts">
  import { navigate, route } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { auth } from '../auth/auth.store.svelte';
  import { review } from './review.store.svelte';

  const count = $derived(review.pending.length);
</script>

{#if auth.canSell && count > 0 && route.name !== 'confirm'}
  <button type="button" class="banner" onclick={() => navigate('/confirm')}>
    <span aria-hidden="true">⏳</span>
    {auth.isAdmin ? ro.review.bannerAdmin(count) : ro.review.bannerStaff(count)}
  </button>
{/if}

<style>
  .banner {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    width: 100%;
    min-height: var(--tap);
    padding: var(--space-2) var(--space-4);
    border: 0;
    border-bottom: 2px solid var(--color-warning);
    background: var(--color-warning-bg);
    color: var(--color-warning);
    font-weight: 700;
    text-align: left;
  }
</style>
