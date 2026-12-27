export type NotificationCategory =
  | "new_opportunity"
  | "application_update"
  | "interview_schedule"
  | "event_reminder"
  | "attendance_update"
  | "trust_statement"
  | "policy_announcement"
  | "admin_message";

export interface EmailDispatchRequest {
  recipientEmail: string;
  subject: string;
  bodyText: string;
  hasExplicitConsent: boolean;
}

export interface EmailDispatchResult {
  dispatched: boolean;
  mode: "dry_run" | "provider_disabled" | "consent_required" | "sent";
  reason: string;
}

export function isEmailProviderConfigured(): boolean {
  return (
    process.env.NOTIFICATION_EMAIL_PROVIDER_ENABLED === "true" &&
    Boolean(process.env.NOTIFICATION_EMAIL_PROVIDER_API_KEY)
  );
}

/**
 * Configurable notification email adapter.
 * Never sends real emails unless provider configuration AND explicit consent are satisfied.
 */
export async function dispatchNotificationEmail(
  request: EmailDispatchRequest
): Promise<EmailDispatchResult> {
  if (!request.hasExplicitConsent) {
    return {
      dispatched: false,
      mode: "consent_required",
      reason: "Email dispatch skipped: explicit user notification consent not confirmed.",
    };
  }

  if (!isEmailProviderConfigured()) {
    return {
      dispatched: false,
      mode: "provider_disabled",
      reason:
        "Email provider is not enabled/configured; notification delivered in-app only.",
    };
  }

  return {
    dispatched: false,
    mode: "dry_run",
    reason:
      "Email provider adapter ready; actual SMTP/API transport deferred until institutional sender domain is verified.",
  };
}
