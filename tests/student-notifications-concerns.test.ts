import assert from "node:assert/strict";
import test from "node:test";
import { dispatchNotificationEmail } from "../src/lib/notifications/provider.ts";

test("Notification email provider does NOT send real emails without consent and provider config", async () => {
  const noConsent = await dispatchNotificationEmail({
    recipientEmail: "synth@example.invalid",
    subject: "Test",
    bodyText: "Body",
    hasExplicitConsent: false,
  });
  assert.equal(noConsent.dispatched, false);
  assert.equal(noConsent.mode, "consent_required");

  const unconfigured = await dispatchNotificationEmail({
    recipientEmail: "synth@example.invalid",
    subject: "Test",
    bodyText: "Body",
    hasExplicitConsent: true,
  });
  assert.equal(unconfigured.dispatched, false);
  assert.equal(unconfigured.mode, "provider_disabled");
});
