// Runs a Valibot schema and converts failures into a 400 AppError.
import * as v from 'valibot';
import { AppError } from './errors';

/** Parses `data` with `schema` or throws AppError(400, "invalid_request"). */
export function parseOrThrow<S extends v.GenericSchema>(
  schema: S,
  data: unknown,
): v.InferOutput<S> {
  const result = v.safeParse(schema, data);
  if (result.success) return result.output;
  const issues = result.issues.slice(0, 5).map((i) => i.message);
  throw new AppError(400, 'invalid_request', issues);
}
