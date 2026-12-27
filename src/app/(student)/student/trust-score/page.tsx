import type { Metadata } from "next";
import {
  GRACE_PASSES_PER_SEMESTER,
  PLATFORM_NAME,
} from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  TrustScoreView,
  type TrustScoreDashboardData,
} from "@/components/student/trust-score-view";
import type { TrustStanding } from "@/types";

export const metadata: Metadata = {
  title: "Trust Score",
  description: `Auditable student Trust Score ledger for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

function buildSyntheticDevelopmentPreview(): TrustScoreDashboardData {
  return {
    isSyntheticPreview: true,
    appliedScore: 100,
    standing: "good_standing",
    lastCalculatedAt: new Date().toISOString(),
    previousSemesterScore: null,
    earnedPointsTotal: 0,
    appliedDeductionsTotal: 0,
    gracePassesUsed: 0,
    gracePassesAllowed: GRACE_PASSES_PER_SEMESTER,
    appliedTransactions: [
      {
        id: "synth-tx-1",
        sequenceNumber: 1,
        transactionType: "initial_grant",
        pointsDelta: 100,
        balanceAfter: 100,
        reason: "Synthetic development baseline (not an official score)",
        policyReference: "Development Preview",
        createdAt: new Date().toISOString(),
      },
    ],
    pendingReviews: [],
    statements: [],
    activePolicySummary:
      "Synthetic development preview shown because no verified trust_accounts row exists yet.",
  };
}

export default async function StudentTrustScorePage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const studentId = (registryRaw as { id?: string } | null)?.id;
  if (!studentId) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before viewing your Trust Score."
      />
    );
  }

  const [
    { data: accountRaw },
    { data: txRaw },
    { data: statementsRaw },
    { count: graceCount },
    { data: pendingDisputesRaw },
    { data: openNoticesRaw },
    { data: activePolicyRaw },
  ] = await Promise.all([
    supabase
      .from("trust_accounts")
      .select("current_score, standing, last_calculated_at")
      .eq("student_id", studentId)
      .maybeSingle(),
    supabase
      .from("trust_transactions")
      .select(
        "id, sequence_number, transaction_type, points_delta, balance_after, reason, created_at, policy_versions(policy_code, version_label)"
      )
      .eq("student_id", studentId)
      .order("sequence_number", { ascending: false }),
    supabase
      .from("trust_statements")
      .select(
        "id, statement_period_start, statement_period_end, opening_balance, closing_balance, standing_at_close, generated_at"
      )
      .eq("student_id", studentId)
      .order("statement_period_end", { ascending: false }),
    supabase
      .from("attendance_records")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId)
      .eq("grace_pass_applied", true),
    supabase
      .from("attendance_disputes")
      .select("id, reason_category, status, created_at")
      .eq("student_id", studentId)
      .in("status", ["submitted", "under_review"])
      .order("created_at", { ascending: false }),
    supabase
      .from("notices")
      .select("id, title, issued_at")
      .eq("student_id", studentId)
      .is("acknowledged_at", null)
      .order("issued_at", { ascending: false }),
    supabase
      .from("policy_versions")
      .select("title, version_label, summary")
      .eq("is_active", true)
      .order("effective_from", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const account = accountRaw as {
    current_score?: number;
    standing?: TrustStanding;
    last_calculated_at?: string;
  } | null;

  if (!account && process.env.NODE_ENV !== "production") {
    return <TrustScoreView data={buildSyntheticDevelopmentPreview()} />;
  }

  const transactions = (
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
    return {
      id: tx.id,
      sequenceNumber: tx.sequence_number,
      transactionType: tx.transaction_type,
      pointsDelta: Number(tx.points_delta),
      balanceAfter: Number(tx.balance_after),
      reason: tx.reason,
      policyReference: pv
        ? `${pv.policy_code ?? "Policy"} ${pv.version_label ?? ""}`.trim()
        : null,
      createdAt: tx.created_at,
    };
  });

  const earnedPointsTotal = transactions
    .filter((t) => t.pointsDelta > 0 && t.transactionType !== "initial_grant")
    .reduce((acc, t) => acc + t.pointsDelta, 0);

  const appliedDeductionsTotal = transactions
    .filter((t) => t.pointsDelta < 0)
    .reduce((acc, t) => acc + Math.abs(t.pointsDelta), 0);

  const statements = (
    (statementsRaw ?? []) as Array<{
      id: string;
      statement_period_start: string;
      statement_period_end: string;
      opening_balance: number;
      closing_balance: number;
      standing_at_close: TrustStanding;
      generated_at: string;
    }>
  ).map((s) => ({
    id: s.id,
    periodStart: s.statement_period_start,
    periodEnd: s.statement_period_end,
    openingBalance: Number(s.opening_balance),
    closingBalance: Number(s.closing_balance),
    standingAtClose: s.standing_at_close,
    generatedAt: s.generated_at,
  }));

  const pendingReviews = [
    ...(
      (pendingDisputesRaw ?? []) as Array<{
        id: string;
        reason_category: string;
        status: string;
        created_at: string;
      }>
    ).map((d) => ({
      id: `disp-${d.id}`,
      source: "attendance_dispute" as const,
      title: `Attendance dispute (${d.reason_category})`,
      status: d.status,
      submittedAt: d.created_at,
    })),
    ...(
      (openNoticesRaw ?? []) as Array<{
        id: string;
        title: string;
        issued_at: string;
      }>
    ).map((n) => ({
      id: `notice-${n.id}`,
      source: "conduct_notice" as const,
      title: n.title,
      status: "pending_review",
      submittedAt: n.issued_at,
    })),
  ];

  const policyRow = activePolicyRaw as {
    title?: string;
    version_label?: string;
    summary?: string | null;
  } | null;

  const data: TrustScoreDashboardData = {
    isSyntheticPreview: false,
    appliedScore: account ? Number(account.current_score) : null,
    standing: account?.standing ?? null,
    lastCalculatedAt: account?.last_calculated_at ?? null,
    previousSemesterScore:
      statements.length > 0 ? statements[0].closingBalance : null,
    earnedPointsTotal,
    appliedDeductionsTotal,
    gracePassesUsed: graceCount ?? 0,
    gracePassesAllowed: GRACE_PASSES_PER_SEMESTER,
    appliedTransactions: transactions,
    pendingReviews,
    statements,
    activePolicySummary: policyRow
      ? `${policyRow.title ?? "Active Policy"} (${policyRow.version_label ?? ""}): ${policyRow.summary ?? ""}`.trim()
      : null,
  };

  return <TrustScoreView data={data} />;
}
