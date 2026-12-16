// In-memory Airtable: records calls so tests can assert the API-call budget.
import type { AirtableApi, AirtableRecord } from '../src/airtable/client';

export interface FakeAirtable extends AirtableApi {
  calls: string[];
}

/** Creates a fake with starting records per table. */
export function createFakeAirtable(seed: Record<string, AirtableRecord[]> = {}): FakeAirtable {
  const tables = new Map(Object.entries(seed));
  let counter = 0;
  const calls: string[] = [];
  return {
    calls,
    async reserve() {},
    async list(table) {
      calls.push(`list:${table}`);
      return tables.get(table) ?? [];
    },
    async create(table, records) {
      calls.push(`create:${table}`);
      const made = records.map((fields) => ({
        id: `rec${String(++counter).padStart(14, '0')}`,
        createdTime: '2026-11-16T10:00:00.000Z',
        fields,
      }));
      tables.set(table, [...(tables.get(table) ?? []), ...made]);
      return made;
    },
    async update(table, records) {
      calls.push(`update:${table}`);
      const rows = tables.get(table) ?? [];
      return records.map((u) => {
        const row = rows.find((r) => r.id === u.id) as AirtableRecord;
        row.fields = { ...row.fields, ...u.fields };
        return row;
      });
    },
    async remove(table, ids) {
      calls.push(`remove:${table}`);
      tables.set(
        table,
        (tables.get(table) ?? []).filter((r) => !ids.includes(r.id)),
      );
    },
  };
}

/** A Books record with the fields the mapper reads. */
export function bookRecord(id: string, stock: number, extra: Record<string, unknown> = {}) {
  return {
    id,
    createdTime: '2026-11-01T10:00:00.000Z',
    fields: { Title: `Carte ${id}`, Price: 35, Stock: stock, Active: true, ...extra },
  } satisfies AirtableRecord;
}
