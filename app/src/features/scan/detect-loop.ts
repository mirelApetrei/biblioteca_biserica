// Barcode detection: the browser's native BarcodeDetector when present (Android),
// otherwise the zxing WebAssembly ponyfill (iOS), loaded lazily and served from our own site.
import { toIsbn13 } from '@librarie/shared';

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/** Creates a detector for EAN-13 barcodes (which is what ISBNs are printed as). */
export async function createDetector(): Promise<Detector> {
  const Native = (globalThis as { BarcodeDetector?: new (o: { formats: string[] }) => Detector })
    .BarcodeDetector;
  if (Native) return new Native({ formats: ['ean_13'] });
  const [{ BarcodeDetector, setZXingModuleOverrides }, wasm] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);
  setZXingModuleOverrides({
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasm.default : prefix + path,
  });
  return new BarcodeDetector({ formats: ['ean_13'] });
}

/** Checks the video ~4 times a second; calls `onIsbn` once with a valid ISBN-13. Returns stop(). */
export function startDetectLoop(
  video: HTMLVideoElement,
  detector: Detector,
  onIsbn: (isbn: string) => void,
) {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      for (const code of await detector.detect(video)) {
        const isbn = toIsbn13(code.rawValue);
        if (isbn && !stopped) {
          stopped = true;
          return onIsbn(isbn);
        }
      }
    } catch {
      // A failed frame is not an error; try the next one.
    }
    setTimeout(tick, 250);
  };
  void tick();
  return () => {
    stopped = true;
  };
}
