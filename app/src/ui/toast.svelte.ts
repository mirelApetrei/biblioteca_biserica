// Tiny global toast queue. Call showToast() from anywhere; <Toast /> renders it.

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const toasts: { items: ToastMessage[] } = $state({ items: [] });
let nextId = 1;

/** Shows a message for `durationMs`, optionally with an action button (e.g. Undo). */
export function showToast(
  text: string,
  options: {
    actionLabel?: string;
    onAction?: () => void;
    durationMs?: number;
    onExpire?: () => void;
  } = {},
): void {
  const id = nextId++;
  toasts.items.push({ id, text, actionLabel: options.actionLabel, onAction: options.onAction });
  setTimeout(() => {
    dismissToast(id);
    options.onExpire?.();
  }, options.durationMs ?? 4000);
}

/** Removes a toast. */
export function dismissToast(id: number): void {
  toasts.items = toasts.items.filter((t) => t.id !== id);
}
