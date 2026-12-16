// Sends queued changes to the Worker: batches of 10, retry-safe thanks to idempotency keys.
import {
  type BookCreateResult,
  type CreateBookInput,
  type MovementInput,
  type MovementResult,
  stockDelta,
} from '@librarie/shared';
import { createBooks } from '../api/books.api';
import { ApiError, NetworkError } from '../api/http';
import { postMovements } from '../api/movements.api';
import { addStock, putBook } from '../db/books.repo';
import { db, isTempId, type OutboxItem, TEMP_PREFIX } from '../db/db';
import { setMeta } from '../db/meta.repo';
import {
  bumpAttempts,
  dueItems,
  markConflict,
  markFailed,
  remapBookId,
  removeItems,
} from '../db/outbox.repo';
import { chunks } from '../lib/chunk';

export interface FlushDeps {
  sendMovements: (list: MovementInput[]) => Promise<MovementResult[]>;
  sendBooks: (list: CreateBookInput[]) => Promise<BookCreateResult[]>;
  now: () => number;
}

export interface FlushOutcome {
  sent: number;
  failed: number;
  /** True when the network was unreachable or the server asked us to slow down. */
  stopped: boolean;
}

const defaults: FlushDeps = { sendMovements: postMovements, sendBooks: createBooks, now: Date.now };

/** Runs one request; converts expected errors into outbox state. Returns null if it failed. */
async function attempt<T>(items: OutboxItem[], outcome: FlushOutcome, send: () => Promise<T>) {
  const ids = items.map((i) => i.id);
  try {
    return await send();
  } catch (error) {
    if (error instanceof NetworkError) {
      outcome.stopped = true;
    } else if (
      error instanceof ApiError &&
      error.status >= 400 &&
      error.status < 500 &&
      ![401, 429].includes(error.status)
    ) {
      await markFailed(ids, error.code);
      outcome.failed += ids.length;
    } else if (error instanceof ApiError) {
      await bumpAttempts(ids);
      outcome.stopped = true;
    } else {
      throw error;
    }
    return null;
  }
}

async function flushBooks(items: OutboxItem[], deps: FlushDeps, outcome: FlushOutcome) {
  for (const batch of chunks(items)) {
    if (outcome.stopped) return;
    const results = await attempt(batch, outcome, () =>
      deps.sendBooks(batch.map((i) => i.payload as CreateBookInput)),
    );
    for (const result of results ?? []) {
      const tempId = `${TEMP_PREFIX}${result.clientRequestId}`;
      await db.books.delete(tempId);
      if (result.book) {
        await putBook(result.book);
        await remapBookId(tempId, result.book.id);
        await removeItems([result.clientRequestId]);
        outcome.sent += 1;
      } else if (result.existing) {
        await putBook(result.existing);
        await markConflict(result.clientRequestId, { existing: result.existing });
      } else if (result.status === 'duplicate') {
        // Saved earlier and deleted since by the admin: nothing left to send.
        await removeItems([result.clientRequestId]);
      } else {
        await markFailed([result.clientRequestId], result.reason ?? 'rejected');
        outcome.failed += 1;
      }
    }
  }
}

async function flushMovements(items: OutboxItem[], deps: FlushDeps, outcome: FlushOutcome) {
  const ready = items.filter((i) => !isTempId((i.payload as MovementInput).bookId));
  for (const batch of chunks(ready)) {
    if (outcome.stopped) return;
    const results = await attempt(batch, outcome, () =>
      deps.sendMovements(batch.map((i) => i.payload as MovementInput)),
    );
    for (const result of results ?? []) {
      if (result.other) {
        // Not counted until the person answers, so the shown stock stays true.
        const sent = batch.find((i) => i.id === result.clientRequestId)?.payload as MovementInput;
        await addStock(sent.bookId, -stockDelta(sent.type, sent.quantity));
        await markConflict(result.clientRequestId, { other: result.other });
      } else if (result.status === 'rejected') {
        await markFailed([result.clientRequestId], result.reason ?? 'rejected');
        outcome.failed += 1;
      } else {
        await removeItems([result.clientRequestId]);
        outcome.sent += 1;
      }
    }
  }
}

/** Sends everything that is due. Safe to call often; repeats never double-apply. */
export async function flushOutbox(deps: FlushDeps = defaults): Promise<FlushOutcome> {
  const outcome: FlushOutcome = { sent: 0, failed: 0, stopped: false };
  await flushBooks(
    (await dueItems(deps.now())).filter((i) => i.kind === 'book'),
    deps,
    outcome,
  );
  const movements = (await dueItems(deps.now())).filter((i) => i.kind === 'movement');
  await flushMovements(movements, deps, outcome);
  return outcome;
}

/** Deletes items the server refused and forces a full catalog reload to undo their local effect. */
export async function discardFailed(): Promise<void> {
  const failed = await db.outbox.where('status').equals('failed').toArray();
  await removeItems(failed.map((i) => i.id));
  await setMeta('catalogVersion', '');
}
