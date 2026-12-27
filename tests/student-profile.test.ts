import assert from "node:assert/strict";
import test from "node:test";
import { studentSelfUpdateSchema } from "../src/lib/validations/profile.ts";

test("Student profile validation accepts valid personal fields, URLs, and career interests", () => {
  const result = studentSelfUpdateSchema.safeParse({
    preferredName: "Synthetic Preferred",
    bio: "Building reliable backend systems.",
    contactPhone: "+91 98765 43210",
    linkedinUrl: "https://linkedin.com/in/synthetic",
    githubUrl: "https://github.com/synthetic",
    portfolioUrl: "https://synthetic.dev",
    skillsSummary: ["TypeScript", "PostgreSQL"],
    careerInterests: ["Backend Engineering", "Distributed Systems"],
  });
  assert.equal(result.success, true);
});

test("Student profile validation rejects javascript: or malformed URLs", () => {
  const bad = studentSelfUpdateSchema.safeParse({
    linkedinUrl: "javascript:alert(1)",
  });
  assert.equal(bad.success, false);

  const badPortfolio = studentSelfUpdateSchema.safeParse({
    portfolioUrl: "not-a-url",
  });
  assert.equal(badPortfolio.success, false);
});

test("Student profile validation strictly rejects institutional fields (campusId, rollNumber, verificationStatus)", () => {
  const attempt = studentSelfUpdateSchema.safeParse({
    bio: "Valid bio",
    rollNumber: "HACK-001",
    campusId: "11111111-1111-4111-8111-111111111102",
    verificationStatus: "verified",
  });
  assert.equal(attempt.success, false);
});
