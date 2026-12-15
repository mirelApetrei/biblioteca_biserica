// Validation of the text form: converts it into the exact bodies the Worker expects.
import {
  type CreateBookInput,
  CreateBookSchema,
  type UpdateBookInput,
  UpdateBookSchema,
} from '@librarie/shared';
import * as v from 'valibot';
import { ro } from '../../i18n/ro';
import { parseMoney } from '../../lib/money';
import type { BookFormState, FormErrors } from './book-form';

const num = (text: string) => (text.trim() === '' ? null : Number(text));

function candidate(f: BookFormState) {
  return {
    title: f.title,
    subtitle: f.subtitle,
    authors: f.authors
      .split(';')
      .map((a) => a.trim())
      .filter(Boolean),
    isbn: f.isbn,
    publisher: f.publisher,
    year: num(f.year),
    language: f.language,
    pages: num(f.pages),
    categoryId: f.categoryId || null,
    description: f.description,
    price: parseMoney(f.price),
    currency: f.currency,
    lowStockAt: Number(f.lowStockAt || 1),
    location: f.location,
    metaSource: f.metaSource,
    coverFrontUrl: f.coverFrontUrl,
    coverBackUrl: f.coverBackUrl,
    inside1Url: f.inside1Url,
    inside2Url: f.inside2Url,
  };
}

function collectErrors(issues: v.BaseIssue<unknown>[]): FormErrors {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path?.[0]?.key ?? '');
    if (key && !errors[key]) errors[key] = key === 'title' ? ro.form.required : ro.form.invalid;
  }
  return errors as FormErrors;
}

export type Validated<T> =
  | { value: T; errors?: undefined }
  | { value?: undefined; errors: FormErrors };

/** Validates a new-book form and builds the request body. */
export function validateNew(
  form: BookFormState,
  clientRequestId: string,
): Validated<CreateBookInput> {
  const result = v.safeParse(CreateBookSchema, {
    ...candidate(form),
    stock: Number(form.stock || 0),
    clientRequestId,
  });
  return result.success ? { value: result.output } : { errors: collectErrors(result.issues) };
}

/** Validates an edit form and builds the PATCH body. */
export function validateEdit(
  form: BookFormState,
  baseModifiedAt?: string,
): Validated<UpdateBookInput> {
  const result = v.safeParse(UpdateBookSchema, { ...candidate(form), baseModifiedAt });
  return result.success ? { value: result.output } : { errors: collectErrors(result.issues) };
}
