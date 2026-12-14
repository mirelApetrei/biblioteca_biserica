<!-- Live camera picture that reports every ISBN it sees. Fills its parent. -->
<script lang="ts">
  import { startCamera, stopCamera } from './camera';
  import { createDetector, startDetectLoop } from './detect-loop';

  let { onisbn, onfail }: { onisbn: (isbn: string) => void; onfail: () => void } = $props();

  let video: HTMLVideoElement | undefined = $state();

  $effect(() => {
    if (!video) return;
    const element = video;
    let stream: MediaStream | null = null;
    let stopLoop = () => {};
    let alive = true;
    (async () => {
      try {
        stream = await startCamera(element);
        // Closed while the camera was still starting: release it again.
        if (!alive) return stopCamera(stream);
        const detector = await createDetector();
        if (alive) stopLoop = startDetectLoop(element, detector, (isbn) => onisbn(isbn));
      } catch {
        if (alive) onfail();
      }
    })();
    return () => {
      alive = false;
      stopLoop();
      stopCamera(stream);
    };
  });
</script>

<video bind:this={video} playsinline muted></video>

<style>
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
