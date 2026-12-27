import assert from "node:assert/strict";
import test from "node:test";
import {
  getIstWeekStartIso,
  groupAttendanceByWeek,
} from "../src/lib/student/attendance-helpers.ts";

test("Attendance groups records accurately by IST week starting Monday", () => {
  const week = getIstWeekStartIso("2026-12-27T06:30:00.000Z"); // Sunday Dec 27 -> Monday Dec 21
  assert.equal(week, "2026-12-21");

  const summary = groupAttendanceByWeek([
    {
      id: "1",
      eventId: "e1",
      eventTitle: "Workshop A",
      eventType: "workshop",
      startsAt: "2026-12-22T05:00:00.000Z",
      endsAt: "2026-12-22T07:00:00.000Z",
      status: "present",
      openingCheckedAt: "2026-12-22T04:55:00.000Z",
      closingCheckedAt: "2026-12-22T07:05:00.000Z",
      gracePassApplied: false,
      disputeStatus: null,
    },
    {
      id: "2",
      eventId: "e2",
      eventTitle: "Prep Session B",
      eventType: "placement_prep",
      startsAt: "2026-12-24T05:00:00.000Z",
      endsAt: "2026-12-24T07:00:00.000Z",
      status: "late_entry",
      openingCheckedAt: "2026-12-24T05:25:00.000Z",
      closingCheckedAt: "2026-12-24T07:05:00.000Z",
      gracePassApplied: true,
      disputeStatus: null,
    },
  ]);

  assert.equal(summary.length, 1);
  assert.equal(summary[0]?.present, 1);
  assert.equal(summary[0]?.lateEntry, 1);
});
