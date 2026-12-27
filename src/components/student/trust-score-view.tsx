import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  FileText,
  Scale,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHead as TH,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import type { TrustStanding } from "@/types";

export interface AppliedTrustTransaction {
  id: string;
  sequenceNumber: number;
  transactionType: string;
  pointsDelta: number;
  balanceAfter: number;
  reason: string;
  policyReference: string | null;
  createdAt: string;
}

export interface PendingReviewItem {
  id: string;
  source: "attendance_dispute" | "conduct_notice";
  title: string;
  status: string;
  submittedAt: string;
}

export interface TrustStatementRow {
  id: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
  standingAtClose: TrustStanding;
  generatedAt: string;
}

export interface TrustScoreDashboardData {
  isSyntheticPreview: boolean;
  appliedScore: number | null;
  standing: TrustStanding | null;
  lastCalculatedAt: string | null;
  previousSemesterScore: number | null;
  earnedPointsTotal: number;
  appliedDeductionsTotal: number;
  gracePassesUsed: number;
  gracePassesAllowed: number | null;
  appliedTransactions: AppliedTrustTransaction[];
  pendingReviews: PendingReviewItem[];
  statements: TrustStatementRow[];
  activePolicySummary: string | null;
}

function formatStanding(standing: TrustStanding | null): string {
  if (!standing) return "Unavailable";
  return standing
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function TrustScoreView({ data }: { data: TrustScoreDashboardData }) {
  const graceRemaining =
    data.gracePassesAllowed !== null
      ? Math.max(0, data.gracePassesAllowed - data.gracePassesUsed)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trust Score</h1>
          <p className="text-sm text-muted-foreground">
            Auditable, append-only Trust Score ledger and monthly statements.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/student/trust-score/history" />}
          >
            <FileText className="mr-1.5 size-4" aria-hidden="true" />
            History & Statements
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/student/policy" />}
          >
            <Scale className="mr-1.5 size-4" aria-hidden="true" />
            Policy Centre
          </Button>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href="/student/concerns" />}
          >
            Submit Dispute / Appeal
          </Button>
        </div>
      </div>

      {data.isSyntheticPreview && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-muted/40 p-3 text-xs text-foreground"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <strong>Synthetic Development Preview:</strong> No verified{" "}
            <code>trust_accounts</code> row is provisioned for your account yet.
            The sample figures below are clearly labelled synthetic development
            data and do not represent an official student score.
          </div>
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Current Applied Score</CardDescription>
              <ShieldCheck className="size-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-3xl">
              {data.appliedScore !== null ? data.appliedScore : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            <Badge variant="outline">{formatStanding(data.standing)}</Badge>
            {data.lastCalculatedAt && (
              <p className="pt-1">
                Updated {formatIstDateTime(data.lastCalculatedAt)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Previous Semester Score</CardDescription>
            <CardTitle className="text-3xl">
              {data.previousSemesterScore !== null
                ? data.previousSemesterScore
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            From your most recent closed semester statement.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Earned vs. Applied Deductions</CardDescription>
            <CardTitle className="flex items-center gap-3 text-xl">
              <span className="flex items-center text-foreground">
                <ArrowUpRight className="mr-0.5 size-4" />+
                {data.earnedPointsTotal}
              </span>
              <span className="flex items-center text-muted-foreground">
                <ArrowDownRight className="mr-0.5 size-4" />-
                {data.appliedDeductionsTotal}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Totals reflect applied ledger transactions only.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Grace Passes</CardDescription>
              <Ticket className="size-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">
              {graceRemaining !== null
                ? `${graceRemaining} Remaining`
                : `${data.gracePassesUsed} Used`}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Used: {data.gracePassesUsed}
            {data.gracePassesAllowed !== null
              ? ` of ${data.gracePassesAllowed} per semester`
              : ""}
          </CardContent>
        </Card>
      </div>

      {/* Applied Score History (Append-Only Ledger) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Applied Score History (Append-Only Ledger)
          </CardTitle>
          <CardDescription>
            Only finalized, policy-approved transactions appear here and affect
            your applied score.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.appliedTransactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No applied Trust Score transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date (IST)</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Reason</TableHead>
                    <TH>Policy Reference</TH>
                    <TableHead className="text-right">Points</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.appliedTransactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatIstDateTime(tx.createdAt)}
                      </TableCell>
                      <TableCell className="capitalize">
                        <Badge variant="secondary">
                          {tx.transactionType.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{tx.reason}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {tx.policyReference ?? "Institutional Policy"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {tx.pointsDelta >= 0
                          ? `+${tx.pointsDelta}`
                          : tx.pointsDelta}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {tx.balanceAfter}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Items (Explicitly Separate & Never Applied to Score) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4" aria-hidden="true" />
            <span>Pending Reviews (Not Applied to Score)</span>
          </CardTitle>
          <CardDescription>
            Pending attendance disputes or open conduct notices do not affect
            your applied Trust Score until a final decision is recorded.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.pendingReviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No pending disputes or open reviews.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.pendingReviews.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Submitted {formatIstDateTime(item.submittedAt)}
                    </p>
                  </div>
                  <Badge variant="outline" className="w-fit capitalize">
                    {item.status.replace("_", " ")} (Not Applied)
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Monthly / Periodic Statements & Policy Explanation */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4" aria-hidden="true" />
              <span>Monthly & Periodic Statements</span>
            </CardTitle>
            <CardDescription>
              Historical Trust Score statement snapshots.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.statements.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No closed monthly statements generated yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {data.statements.map((st) => (
                  <li
                    key={st.id}
                    className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium">
                        {st.periodStart} to {st.periodEnd}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Opening: {st.openingBalance} → Closing:{" "}
                        {st.closingBalance}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {formatStanding(st.standingAtClose)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="size-4" aria-hidden="true" />
              <span>Policy Explanation</span>
            </CardTitle>
            <CardDescription>
              How your Trust Score is governed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              {data.activePolicySummary ??
                "Your Trust Score is maintained exclusively by the institution-approved append-only ledger under Quad Placement Policy v2.0."}
            </p>
            <p className="text-xs">
              Every applied reward, deduction, recovery, or appellate adjustment
              cites its policy version and reason. Confidential investigative
              evidence is never exposed in this view.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
