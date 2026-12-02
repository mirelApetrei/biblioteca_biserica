// Splits a list into batches (the Worker accepts at most 10 items per request).

/** Returns `list` cut into arrays of at most `size` items. */
export function chunks<T>(list: T[], size = 10): T[][] {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );
}
