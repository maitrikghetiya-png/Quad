export { createClient as createBrowserSupabaseClient } from "./client";
export { createClient as createServerSupabaseClient } from "./server";
export {
  getCurrentUser,
  isEmailVerified,
  requireAuthenticatedUser,
  getUserClaims,
  getMfaStatus,
  getUserAccessContext,
  PRIVILEGED_STAFF_ROLES,
  type MfaStatus,
  type UserAccessContext,
} from "./auth";
export {
  SupabaseServiceError,
  normalizeSupabaseError,
} from "./errors";
export { executeSupabaseQuery, type QueryResult } from "./queries";
