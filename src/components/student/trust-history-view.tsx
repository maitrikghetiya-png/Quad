"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import type { TrustStanding } from "@/types";

export type LedgerLifecycleState =
  | "proposed"
  | "pending"
  | "applied"
  | "reversed"
  | "cancelled";

export interface TrustHistoryTimelineItem {
  id: string;
  sequenceNumber: number | null;
  transactionType: string;
  lifecycleState: LedgerLifecycleState;
  pointsDelta: number | null;
  balanceAfter: number | null;
  reason: string;
  policyReference: string | null;
  createdAt: string;
  monthKey: string;
}

export interface SemesterSummaryOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface TrustStatementSummary {
  id: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
  standingAtClose: TrustStanding;
}

export function TrustHistoryView({
  timeline,
  statements,
  semesters,
  gracePassesUsed,
}: {
  timeline: TrustHistoryTimelineItem[];
  statements: TrustStatementSummary[];
  semesters: SemesterSummaryOption[];
  gracePassesUsed: number;
}) {
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of timeline) {
      if (item.monthKey) set.add(item.monthKey);
    }
    return Array.from(set).sort().reverse();
  }, [timeline]);

  const activeSemester = useMemo(
    () => semesters.find((s) => s.id === selectedSemesterId) ?? null,
    [semesters, selectedSemesterId]
  );

  const filteredTimeline = useMemo(() => {
    return timeline.filter((item) => {
      if (selectedMonth !== "all" && item.monthKey !== selectedMonth) {
        return false;
      }
      if (selectedState !== "all" && item.lifecycleState !== selectedState) {
        return false;
      }
      if (activeSemester) {
        const itemDate = item.createdAt.slice(0, 10);
        if (
          itemDate < activeSemester.startDate ||
          itemDate > activeSemester.endDate
        ) {
          return false;
        }
      }
      return true;
    });
  }, [timeline, selectedMonth, selectedState, activeSemester]);

  const earnedPoints = filteredTimeline
    .filter(
      (t) =>
        t.lifecycleState === "applied" &&
        (t.pointsDelta ?? 0) > 0 &&
        t.transactionType !== "initial_grant"
    )
    .reduce((acc, t) => acc + (t.pointsDelta ?? 0), 0);

  const appliedDeductions = filteredTimeline
    .filter((t) => t.lifecycleState === "applied" && (t.pointsDelta ?? 0) < 0)
    .reduce((acc, t) => acc + Math.abs(t.pointsDelta ?? 0), 0);

  const correctionsAndReversals = filteredTimeline.filter(
    (t) =>
      t.transactionType === "correction" ||
      t.transactionType === "appellate_adjustment" ||
      t.lifecycleState === "reversed"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Trust Score History & Statements
          </h1>
          <p className="text-sm text-muted-foreground">
            Read-only timeline of applied ledger transactions, corrections,
            reversals, and pending reviews.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/student/trust-score" />}
        >
          <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
          Back to Trust Score
        </Button>
      </div>

      {/* Summary strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Earned Points (Filtered)</CardDescription>
            <CardTitle className="text-2xl">+{earnedPoints}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Applied Deductions (Filtered)</CardDescription>
            <CardTitle className="text-2xl">-{appliedDeductions}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Corrections & Reversals</CardDescription>
            <CardTitle className="text-2xl">
              {correctionsAndReversals}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grace Passes Used</CardDescription>
            <CardTitle className="text-2xl">{gracePassesUsed}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4" aria-hidden="true" />
            <span>Filter Timeline</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="filterMonth">Month</Label>
            <Select
              value={selectedMonth}
              onValueChange={(v) => v && setSelectedMonth(v)}
            >
              <SelectTrigger id="filterMonth">
                <SelectValue placeholder="All months" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All months</SelectItem>
                {monthOptions.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filterSemester">Semester</Label>
            <Select
              value={selectedSemesterId}
              onValueChange={(v) => v && setSelectedSemesterId(v)}
            >
              <SelectTrigger id="filterSemester">
                <SelectValue placeholder="All semesters" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All semesters</SelectItem>
                {semesters.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filterState">State</Label>
            <Select
              value={selectedState}
              onValueChange={(v) => v && setSelectedState(v)}
            >
              <SelectTrigger id="filterState">
                <SelectValue placeholder="All states" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All states</SelectItem>
                <SelectItem value="applied">Applied</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="proposed">Proposed</SelectItem>
                <SelectItem value="reversed">Reversed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaction Timeline</CardTitle>
          <CardDescription>
            Corrections and appellate reversals appear as separate immutable
            entries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTimeline.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No Trust Score transactions match your selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date (IST)</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Policy Reference</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTimeline.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatIstDateTime(item.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.lifecycleState === "applied"
                              ? "default"
                              : "outline"
                          }
                          className="capitalize"
                        >
                          {item.lifecycleState}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize">
                        {item.transactionType.replace("_", " ")}
                      </TableCell>
                      <TableCell className="text-sm">{item.reason}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {item.policyReference ?? "Institutional Policy"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {item.pointsDelta === null
                          ? "—"
                          : item.pointsDelta >= 0
                            ? `+${item.pointsDelta}`
                            : item.pointsDelta}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {item.balanceAfter !== null ? item.balanceAfter : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Downloadable Monthly Statements */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Monthly Statements (Authorized Download)
          </CardTitle>
          <CardDescription>
            Download your own closed Trust Score statements in CSV format.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {statements.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No monthly statements generated yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {statements.map((st) => (
                <li
                  key={st.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {st.periodStart} to {st.periodEnd}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Opening: {st.openingBalance} • Closing:{" "}
                      {st.closingBalance} • Standing:{" "}
                      {st.standingAtClose.replace("_", " ")}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <a href={`/api/student/trust-statements/${st.id}`} />
                    }
                  >
                    <Download className="mr-1.5 size-3.5" aria-hidden="true" />
                    Download CSV
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
