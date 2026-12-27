import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateStudentEligibility,
  formatCompensationInr,
  summarizeEligibilityCriteria,
} from "../src/lib/student/opportunities-helpers.ts";

test("Opportunities helpers never invent compensation or eligibility when omitted", () => {
  assert.equal(formatCompensationInr(null), "Not disclosed");
  assert.equal(
    summarizeEligibilityCriteria(null),
    "As per official drive notice"
  );
});

test("Opportunities eligibility checks verified CGPA, backlogs, final-year, and placement status", () => {
  const ineligibleCgpa = evaluateStudentEligibility(
    {
      isPlacementEligible: true,
      cgpaVerified: 6.5,
      activeBacklogsCount: 0,
      isFinalYear: true,
    },
    { minCgpa: 7.0 }
  );
  assert.equal(ineligibleCgpa.eligible, false);

  const ineligibleBacklogs = evaluateStudentEligibility(
    {
      isPlacementEligible: true,
      cgpaVerified: 8.2,
      activeBacklogsCount: 2,
      isFinalYear: true,
    },
    { minCgpa: 7.0, maxBacklogs: 0 }
  );
  assert.equal(ineligibleBacklogs.eligible, false);

  const eligible = evaluateStudentEligibility(
    {
      isPlacementEligible: true,
      cgpaVerified: 8.2,
      activeBacklogsCount: 0,
      isFinalYear: true,
    },
    { minCgpa: 7.0, maxBacklogs: 0, finalYearOnly: true }
  );
  assert.equal(eligible.eligible, true);
});
