import assert from "node:assert/strict";
import test from "node:test";
import {
  computeDeclarationDeadline,
  evaluateOfferUpgradeEligibility,
} from "../src/lib/student/offers-policy.ts";

test("Offer upgrade policy enforces 1.5x threshold on fixed CTC only", () => {
  const rejected = evaluateOfferUpgradeEligibility(1000000, 1400000);
  assert.equal(rejected.eligible, false);

  const accepted = evaluateOfferUpgradeEligibility(1000000, 1500000);
  assert.equal(accepted.eligible, true);
});

test("Off-campus declaration deadline adds 3 working days skipping weekends", () => {
  // Friday Dec 25 -> Mon Dec 28 (1), Tue Dec 29 (2), Wed Dec 30 (3)
  const deadline = computeDeclarationDeadline("2026-12-25T00:00:00.000Z");
  assert.equal(deadline.slice(0, 10), "2026-12-30");
});
