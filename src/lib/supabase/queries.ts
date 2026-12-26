import { normalizeSupabaseError } from "./errors";

export interface QueryResult<T> {
  data: T | null;
  error: ReturnType<typeof normalizeSupabaseError> | null;
}

/**
 * Reusable wrapper for Supabase queries with centralized error normalization.
 */
export async function executeSupabaseQuery<T>(
  operation: () => PromiseLike<{ data: T | null; error: unknown }>
): Promise<QueryResult<T>> {
  try {
    const { data, error } = await operation();
    if (error) {
      return {
        data: null,
        error: normalizeSupabaseError(error),
      };
    }
    return { data, error: null };
  } catch (err) {
    return {
      data: null,
      error: normalizeSupabaseError(err),
    };
  }
}
