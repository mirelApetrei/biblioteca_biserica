// Tests for the local catalog copy.
import { beforeEach, describe, expect, it } from 'vitest';
import { listCategories, replaceCatalog } from './books.repo';
import { db } from './db';

describe('local catalog', () => {
  beforeEach(() => db.categories.clear());

  it('lists the categories in their chosen order', async () => {
    const category = (id: string, sortOrder: number) => ({
      id,
      name: id,
      color: '#000',
      sortOrder,
    });
    await replaceCatalog([], [category('a', 3), category('b', 1), category('c', 2)]);
    expect((await listCategories()).map((c) => c.id)).toEqual(['b', 'c', 'a']);
  });
});
