// Book create/update endpoints.
import type { Book, BookCreateResult, CreateBookInput, UpdateBookInput } from '@librarie/shared';
import { request } from './http';

/** Creates up to 10 books in one request. */
export async function createBooks(books: CreateBookInput[]): Promise<BookCreateResult[]> {
  return (await request<{ results: BookCreateResult[] }>('POST', '/books', { books })).results;
}

/** Edits one book. */
export async function updateBook(id: string, patch: UpdateBookInput): Promise<Book> {
  return (await request<{ book: Book }>('PATCH', `/books/${id}`, patch)).book;
}

/** Deletes one book for good (admin only). */
export async function deleteBook(id: string): Promise<void> {
  await request<{ ok: true }>('DELETE', `/books/${id}`);
}
