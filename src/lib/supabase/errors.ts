/**
 * Centralized error normalization for Supabase Auth, PostgREST, and Storage operations.
 */

export class SupabaseServiceError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = "SUPABASE_ERROR", status = 500) {
    super(message);
    this.name = "SupabaseServiceError";
    this.code = code;
    this.status = status;
  }
}

interface ErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function normalizeSupabaseError(
  error: unknown,
  fallbackMessage = "An unexpected database or authentication error occurred."
): SupabaseServiceError {
  if (error instanceof SupabaseServiceError) {
    return error;
  }

  if (error && typeof error === "object") {
    const err = error as ErrorLike;
    return new SupabaseServiceError(
      err.message ?? fallbackMessage,
      err.code ?? "SUPABASE_ERROR",
      typeof err.status === "number" ? err.status : 500
    );
  }

  if (typeof error === "string" && error.length > 0) {
    return new SupabaseServiceError(error);
  }

  return new SupabaseServiceError(fallbackMessage);
}
