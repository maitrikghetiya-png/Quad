import assert from "node:assert/strict";
import test from "node:test";
import { evaluateAuthoritativeDriveEligibility } from "../src/lib/student/drive-eligibility.ts";

const BASE_INPUT = {
  driveStatus: "published",
  driveTier: "standard" as const,
  applicationDeadline: "2099-01-01T00:00:00.000Z",
  driveCampusId: "11111111-1111-4111-8111-111111111101",
  targetCampusIds: [],
  eligibilityCriteria: { minCgpa: 7.0, maxBacklogs: 0 },
  studentCampusId: "11111111-1111-4111-8111-111111111101",
  verificationStatus: "verified",
  isPlacementEligible: true,
  cgpaVerified: 8.1,
  activeBacklogsCount: 0,
  isFinalYear: true,
  appliedTrustScore: 100,
  hasActivePause: false,
  alreadyApplied: false,
  nowMs: new Date("2026-12-27T00:00:00.000Z").getTime(),
};

test("Drive eligibility rejects applications after deadline", () => {
  const res = evaluateAuthoritativeDriveEligibility({
    ...BASE_INPUT,
    applicationDeadline: "2026-12-01T00:00:00.000Z",
  });
  assert.equal(res.status, "ineligible");
  assert.equal(res.canApply, false);
});

test("Drive eligibility enforces applied Trust Score for premium drives and returns unavailable when score missing", () => {
  const unavailable = evaluateAuthoritativeDriveEligibility({
    ...BASE_INPUT,
    driveTier: "premium",
    appliedTrustScore: null,
  });
  assert.equal(unavailable.status, "unavailable");
  assert.equal(unavailable.canApply, false);

  const lowScore = evaluateAuthoritativeDriveEligibility({
    ...BASE_INPUT,
    driveTier: "premium",
    appliedTrustScore: 90,
  });
  assert.equal(lowScore.status, "ineligible");
  assert.equal(lowScore.canApply, false);

  const eligible = evaluateAuthoritativeDriveEligibility({
    ...BASE_INPUT,
    driveTier: "premium",
    appliedTrustScore: 95,
  });
  assert.equal(eligible.status, "eligible");
  assert.equal(eligible.canApply, true);
});
