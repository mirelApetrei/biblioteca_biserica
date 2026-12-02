<!-- Small loading spinner. -->
<script lang="ts"></script>

<span class="spinner" role="status" aria-label="…"></span>

<style>
  .spinner {
    display: inline-block;
    width: 22px;
    height: 22px;
    border: 3px solid var(--color-border);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
