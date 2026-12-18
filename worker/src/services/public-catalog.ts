// The catalog for church members, who open it with a QR code and have no account.
import type { Book, PublicBook, PublicCatalog, Snapshot } from '@librarie/shared';

/** Fields are listed one by one, so a new private field can never leak by accident. */
const toPublicBook = (b: Book): PublicBook => ({
  id: b.id,
  title: b.title,
  subtitle: b.subtitle,
  authors: b.authors,
  isbn: b.isbn,
  publisher: b.publisher,
  year: b.year,
  language: b.language,
  pages: b.pages,
  categoryId: b.categoryId,
  description: b.description,
  price: b.price,
  currency: b.currency,
  stock: Math.max(0, b.stock),
  coverFrontUrl: b.coverFrontUrl,
  coverBackUrl: b.coverBackUrl,
  inside1Url: b.inside1Url,
  inside2Url: b.inside2Url,
});

/** Hidden books are left out, and so are categories without any visible book. */
export function toPublicCatalog(snapshot: Snapshot): PublicCatalog {
  const books = snapshot.books.filter((b) => b.active).map(toPublicBook);
  const used = new Set(books.map((b) => b.categoryId));
  return { books, categories: snapshot.categories.filter((c) => used.has(c.id)) };
}
