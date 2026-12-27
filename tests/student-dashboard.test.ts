import assert from "node:assert/strict";
import test from "node:test";
import {
  formatIstDateTime,
  summarizeApplicationStatuses,
  summarizeAttendanceRecords,
} from "../src/lib/student/dashboard-helpers.ts";

test("Dashboard formats UTC timestamps into Asia/Kolkata (IST)", () => {
  const formatted = formatIstDateTime("2026-12-27T06:30:00.000Z");
  assert.ok(formatted.includes("IST"));
  assert.ok(formatted.includes("12:00"));
  assert.equal(formatIstDateTime(null), "—");
});

test("Dashboard summarizes application statuses accurately without inventing records", () => {
  const empty = summarizeApplicationStatuses([]);
  assert.equal(empty.total, 0);
  assert.equal(empty.offered, 0);

  const summary = summarizeApplicationStatuses([
    { status: "submitted" },
    { status: "shortlisted" },
    { status: "in_interview" },
    { status: "offered" },
    { status: "withdrawn" },
  ]);
  assert.equal(summary.total, 5);
  assert.equal(summary.submitted, 1);
  assert.equal(summary.shortlisted, 1);
  assert.equal(summary.inInterview, 1);
  assert.equal(summary.offered, 1);
  assert.equal(summary.withdrawn, 1);
});

test("Dashboard summarizes attendance records accurately", () => {
  const summary = summarizeAttendanceRecords([
    { status: "present" },
    { status: "present" },
    { status: "late_entry" },
    { status: "early_exit" },
    { status: "absent" },
  ]);
  assert.equal(summary.total, 5);
  assert.equal(summary.present, 2);
  assert.equal(summary.lateEntry, 1);
  assert.equal(summary.earlyExit, 1);
  assert.equal(summary.absent, 1);
});
