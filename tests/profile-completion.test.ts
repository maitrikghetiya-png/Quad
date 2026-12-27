import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateStudentProfileCompletion,
  DEFAULT_PROFILE_COMPLETION_CONFIG,
} from "../src/lib/profile/completion.ts";

test("Profile completion does NOT count unverified institutional records as completed", () => {
  const unverified = calculateStudentProfileCompletion({
    verificationStatus: "pending",
    contactPhone: "+91 98765 43210",
    bio: "Student bio",
    linkedinUrl: "https://linkedin.com/in/synth",
    skillsSummary: ["TypeScript"],
    activeCvStorageKey: "campus/student_cv/s1/cv.pdf",
  });

  assert.equal(unverified.completedRequiredCount, 5);
  assert.equal(unverified.totalRequiredCount, 6);
  assert.equal(unverified.percentage, 83);
  assert.equal(unverified.status, "in_progress");
  assert.equal(unverified.missingRequiredFields.length, 1);
  assert.equal(
    unverified.missingRequiredFields[0]?.key,
    "institutionalVerification"
  );
  assert.equal(
    unverified.missingRequiredFields[0]?.reason,
    "Pending staff verification"
  );
});

test("Profile completion reaches 100% when all required fields are satisfied and verified, regardless of optional fields", () => {
  const complete = calculateStudentProfileCompletion({
    verificationStatus: "verified",
    contactPhone: "+91 98765 43210",
    bio: "Student bio",
    linkedinUrl: "https://linkedin.com/in/synth",
    skillsSummary: ["TypeScript"],
    activeCvStorageKey: "campus/student_cv/s1/cv.pdf",
    // Optional fields omitted:
    careerInterests: [],
    githubUrl: null,
    portfolioUrl: null,
  });

  assert.equal(complete.percentage, 100);
  assert.equal(complete.status, "complete");
  assert.equal(complete.missingRequiredFields.length, 0);
  assert.equal(complete.missingOptionalFields.length, 3);
});

test("Profile completion supports custom configurable field lists", () => {
  const customConfig = DEFAULT_PROFILE_COMPLETION_CONFIG.filter(
    (f) => f.key === "contactPhone" || f.key === "bio"
  );
  const res = calculateStudentProfileCompletion(
    { contactPhone: "+91 98765 43210", bio: "" },
    customConfig
  );
  assert.equal(res.completedRequiredCount, 1);
  assert.equal(res.totalRequiredCount, 2);
  assert.equal(res.percentage, 50);
  assert.equal(res.missingRequiredFields[0]?.href, "/student/profile");
});
