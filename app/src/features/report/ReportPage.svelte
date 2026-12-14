<!-- Admin report: what was sold, what ran out and what is left, with a button to email it. -->
<script lang="ts">
  import { REPORT_PERIODS, type ReportPeriod, type SalesReport } from '@librarie/shared';
  import { fetchReport, sendReport } from '../../api/ops.api';
  import { ro } from '../../i18n/ro';
  import { formatMoney } from '../../lib/money';
  import Button from '../../ui/Button.svelte';
  import Card from '../../ui/Card.svelte';
  import Spinner from '../../ui/Spinner.svelte';
  import { showToast } from '../../ui/toast.store.svelte';

  let period = $state<ReportPeriod>('current');
  let report = $state<SalesReport | null>(null);
  let failed = $state(false);
  let sending = $state(false);

  $effect(() => {
    const wanted = period;
    report = null;
    failed = false;
    fetchReport(wanted)
      .then((r) => wanted === period && (report = r))
      .catch(() => wanted === period && (failed = true));
  });

  const day = (iso: string) => new Date(iso).toLocaleDateString('ro-RO', { dateStyle: 'medium' });

  async function send() {
    sending = true;
    try {
      await sendReport(period);
      showToast(ro.report.sent);
    } catch {
      showToast(ro.auth.emailFailed);
    } finally {
      sending = false;
    }
  }
</script>

{#snippet section(title: string, summary: string, rows: { id: string; name: string; value: string }[])}
  <Card>
    <h2>{title}</h2>
    <p class="muted">{summary}</p>
    {#if rows.length === 0}
      <p>{ro.report.none}</p>
    {:else}
      <ul>
        {#each rows as row (row.id)}<li><span>{row.name}</span><strong>{row.value}</strong></li>{/each}
      </ul>
    {/if}
  </Card>
{/snippet}

<div class="page">
  <h1>{ro.report.title}</h1>
  <div class="periods" role="group" aria-label={ro.report.title}>
    {#each REPORT_PERIODS as option (option)}
      <Button variant={period === option ? 'primary' : 'secondary'} onclick={() => (period = option)}>
        {ro.report.periods[option]}
      </Button>
    {/each}
  </div>
  {#if failed}
    <p>{ro.common.error}</p>
  {:else if !report}
    <Spinner />
  {:else}
    <p class="muted">{day(report.from)} – {day(report.to)}</p>
    {@render section(
      ro.report.sold,
      `${ro.report.copies(report.soldCopies)} · ${formatMoney(report.revenue)}`,
      report.sold.map((l) => ({ id: l.bookId, name: l.title, value: `${l.quantity} · ${formatMoney(l.revenue)}` })),
    )}
    {@render section(
      ro.report.outOfStock,
      ro.report.titles(report.outOfStock.length),
      report.outOfStock.map((b) => ({ id: b.bookId, name: b.title, value: String(b.stock) })),
    )}
    {@render section(
      ro.report.inStock,
      `${ro.report.titles(report.inStock.length)} · ${ro.report.copies(report.inStockCopies)}`,
      report.inStock.map((b) => ({ id: b.bookId, name: b.title, value: String(b.stock) })),
    )}
    <Button full disabled={sending} onclick={send}>{ro.report.send}</Button>
    <p class="muted">{ro.report.auto}</p>
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .periods {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .muted {
    margin: 0;
    color: var(--color-muted);
  }
  ul {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: 0;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--color-border);
  }
  li strong {
    white-space: nowrap;
  }
</style>
