import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  TrustHistoryView,
  type LedgerLifecycleState,
  type TrustHistoryTimelineItem,
} from "@/components/student/trust-history-view";
import type { TrustStanding } from "@/types";

export const metadata: Metadata = {
  title: "Trust Score History",
  description: `Detailed Trust Score ledger history for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentTrustScoreHistoryPage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select("id, campus_id")
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as { id?: string; campus_id?: string } | null;
  if (!reg?.id || !reg.campus_id) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before viewing Trust Score history."
      />
    );
  }

  const [
    { data: txRaw },
    { data: statementsRaw },
    { data: termsRaw },
    { count: graceCount },
    { data: disputesRaw },
  ] = await Promise.all([
    supabase
      .from("trust_transactions")
      .select(
        "id, sequence_number, transaction_type, points_delta, balance_after, reason, created_at, policy_versions(policy_code, version_label)"
      )
      .eq("student_id", reg.id)
      .order("sequence_number", { ascending: false }),
    supabase
      .from("trust_statements")
      .select(
        "id, statement_period_start, statement_period_end, opening_balance, closing_balance, standing_at_close"
      )
      .eq("student_id", reg.id)
      .order("statement_period_end", { ascending: false }),
    supabase
      .from("academic_terms")
      .select("id, name, start_date, end_date")
      .eq("campus_id", reg.campus_id)
      .order("start_date", { ascending: false }),
    supabase
      .from("attendance_records")
      .select("id", { count: "exact", head: true })
      .eq("student_id", reg.id)
      .eq("grace_pass_applied", true),
    supabase
      .from("attendance_disputes")
      .select("id, reason_category, status, created_at")
      .eq("student_id", reg.id)
      .in("status", ["submitted", "under_review", "rejected"])
      .order("created_at", { ascending: false }),
  ]);

  const appliedItems: TrustHistoryTimelineItem[] = (
    (txRaw ?? []) as Array<{
      id: string;
      sequence_number: number;
      transaction_type: string;
      points_delta: number;
      balance_after: number;
      reason: string;
      created_at: string;
      policy_versions?:
        | { policy_code?: string; version_label?: string }
        | Array<{ policy_code?: string; version_label?: string }>
        | null;
    }>
  ).map((tx) => {
    const pv = Array.isArray(tx.policy_versions)
      ? tx.policy_versions[0]
      : tx.policy_versions;
    const lifecycleState: LedgerLifecycleState =
      tx.transaction_type === "appellate_adjustment" ? "reversed" : "applied";
    return {
      id: tx.id,
      sequenceNumber: tx.sequence_number,
      transactionType: tx.transaction_type,
      lifecycleState,
      pointsDelta: Number(tx.points_delta),
      balanceAfter: Number(tx.balance_after),
      reason: tx.reason,
      policyReference: pv
        ? `${pv.policy_code ?? "Policy"} ${pv.version_label ?? ""}`.trim()
        : null,
      createdAt: tx.created_at,
      monthKey: tx.created_at.slice(0, 7),
    };
  });

  const disputeItems: TrustHistoryTimelineItem[] = (
    (disputesRaw ?? []) as Array<{
      id: string;
      reason_category: string;
      status: string;
      created_at: string;
    }>
  ).map((d) => ({
    id: `disp-${d.id}`,
    sequenceNumber: null,
    transactionType: "attendance_dispute",
    lifecycleState:
      d.status === "submitted"
        ? "proposed"
        : d.status === "under_review"
          ? "pending"
          : "cancelled",
    pointsDelta: null,
    balanceAfter: null,
    reason: `Attendance dispute (${d.reason_category})`,
    policyReference: "Attendance & Dispute Review",
    createdAt: d.created_at,
    monthKey: d.created_at.slice(0, 7),
  }));

  const timeline = [...appliedItems, ...disputeItems].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const statements = (
    (statementsRaw ?? []) as Array<{
      id: string;
      statement_period_start: string;
      statement_period_end: string;
      opening_balance: number;
      closing_balance: number;
      standing_at_close: TrustStanding;
    }>
  ).map((s) => ({
    id: s.id,
    periodStart: s.statement_period_start,
    periodEnd: s.statement_period_end,
    openingBalance: Number(s.opening_balance),
    closingBalance: Number(s.closing_balance),
    standingAtClose: s.standing_at_close,
  }));

  const semesters = (
    (termsRaw ?? []) as Array<{
      id: string;
      name: string;
      start_date: string;
      end_date: string;
    }>
  ).map((t) => ({
    id: t.id,
    name: t.name,
    startDate: t.start_date,
    endDate: t.end_date,
  }));

  return (
    <TrustHistoryView
      timeline={timeline}
      statements={statements}
      semesters={semesters}
      gracePassesUsed={graceCount ?? 0}
    />
  );
}
