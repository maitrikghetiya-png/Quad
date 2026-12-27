import assert from "node:assert/strict";
import test from "node:test";
import {
  ACHIEVEMENT_CATEGORIES,
  createAchievementSchema,
  staffReviewAchievementSchema,
} from "../src/lib/validations/achievements.ts";

test("Achievements validation supports all 8 required categories and rejects self-verification fields", () => {
  assert.equal(ACHIEVEMENT_CATEGORIES.length, 8);

  const valid = createAchievementSchema.safeParse({
    category: "hackathon_win",
    title: "National AI Hackathon Winner",
    issuerOrOrganizer: "Synthetic Tech Org",
    achievedOn: "2026-11-15",
    externalUrl: "https://example.invalid/cert",
  });
  assert.equal(valid.success, true);

  // Strict schema rejects any attempt to submit verificationStatus from client
  const spoofed = createAchievementSchema.safeParse({
    category: "certification",
    title: "Cloud Certification",
    achievedOn: "2026-11-15",
    verificationStatus: "verified",
  });
  assert.equal(spoofed.success, false);
});

test("Staff review schema accepts only verified or rejected decisions", () => {
  assert.equal(
    staffReviewAchievementSchema.safeParse({ decision: "verified" }).success,
    true
  );
  assert.equal(
    staffReviewAchievementSchema.safeParse({
      decision: "rejected",
      reviewNotes: "Missing certificate ID",
    }).success,
    true
  );
});
