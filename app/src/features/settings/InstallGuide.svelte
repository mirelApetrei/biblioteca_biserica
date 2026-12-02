<!-- Step-by-step "Add to Home Screen" instructions for iPhone. Hidden once installed. -->
<script lang="ts">
  import { ro } from '../../i18n/ro';
  import Card from '../../ui/Card.svelte';

  const installed = window.matchMedia('(display-mode: standalone)').matches;
</script>

{#if !installed}
  <Card>
    <h2>{ro.install.title}</h2>
    <ol>
      {#each ro.install.steps as step (step)}<li>{step}</li>{/each}
    </ol>
  </Card>
{/if}

<style>
  ol {
    margin: var(--space-2) 0 0;
    padding-left: var(--space-5);
    display: grid;
    gap: var(--space-1);
  }
</style>
