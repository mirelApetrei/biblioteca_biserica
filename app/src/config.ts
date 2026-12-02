// Build-time configuration. VITE_API_BASE is the public URL of the Worker.
// An empty value falls back to the local dev Worker; the deploy workflow refuses to build without it.

export const API_BASE: string = (import.meta.env.VITE_API_BASE || 'http://localhost:8787').replace(
  /\/$/,
  '',
);

/** Hold time before a sale is sent, so "Anulează" can still cancel it. */
export const UNDO_WINDOW_MS = 5000;
