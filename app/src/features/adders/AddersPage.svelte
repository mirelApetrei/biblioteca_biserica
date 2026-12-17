<!-- Admin: let librarians add books for a while, or stop them. Nobody may by default. -->
<script lang="ts">
  import type { Adder } from '@librarie/shared';
  import { canAdd } from '@librarie/shared';
  import { fetchAdders, setAdders } from '../../api/adders.api';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import Card from '../../ui/Card.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { formatUntil, isUnlimited, PERIODS, periodEnd } from './periods';

  let adders = $state<Adder[]>([]);
  let status = $state<'loading' | 'ready' | 'offline'>('loading');
  let busy = $state(false);

  const isOpen = (a: Adder) => canAdd({ role: 'staff', addUntil: a.addUntil });

  $effect(() => {
    fetchAdders()
      .then((list) => {
        adders = list;
        status = 'ready';
      })
      .catch(() => (status = 'offline'));
  });

  async function change(people: Adder[], until: string | null) {
    if (busy) return;
    busy = true;
    try {
      adders = await setAdders(people.map((a) => a.email), until);
      showToast(until ? ro.adders.opened : ro.adders.closed);
    } catch {
      showToast(ro.common.offlineAction);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet periods(people: Adder[])}
  <div class="periods">
    {#each PERIODS as period (period)}
      <Button variant="secondary" disabled={busy} onclick={() => change(people, periodEnd(period))}>{ro.adders.periods[period]}</Button>
    {/each}
  </div>
{/snippet}

<div class="page">
  <h1>{ro.adders.title}</h1>
  <p class="muted">{ro.adders.hint}</p>
  {#if status !== 'ready'}
    <EmptyState title={status === 'loading' ? ro.common.loading : ro.common.offlineAction} />
  {:else if adders.length === 0}
    <EmptyState title={ro.adders.none} hint={ro.adders.noneHint} />
  {:else}
    {#each adders as person (person.email)}
      <Card>
        <div class="person">
          <h2>{person.name}</h2>
          {#if isOpen(person) && person.addUntil}
            <p class="open">{isUnlimited(person.addUntil) ? ro.adders.openAlways : ro.adders.openUntil(formatUntil(person.addUntil))}</p>
            <Button variant="danger" full disabled={busy} onclick={() => change([person], null)}>{ro.adders.close}</Button>
          {:else}
            <p class="muted">{ro.adders.isClosed}</p>
            {@render periods([person])}
          {/if}
        </div>
      </Card>
    {/each}
    {#if adders.length > 1}
      <Card>
        <div class="person">
          <h2>{ro.adders.everyone}</h2>
          {@render periods(adders)}
          {#if adders.some(isOpen)}
            <Button variant="danger" full disabled={busy} onclick={() => change(adders, null)}>{ro.adders.closeAll}</Button>
          {/if}
        </div>
      </Card>
    {/if}
    <p class="muted">{ro.adders.newPeople}</p>
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .person {
    display: grid;
    gap: var(--space-3);
  }
  h1,
  h2,
  p {
    margin: 0;
  }
  .muted {
    color: var(--color-muted);
  }
  .open {
    color: var(--color-success);
    font-weight: 600;
  }
  .periods {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
