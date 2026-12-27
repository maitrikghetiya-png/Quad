import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  ConcernsView,
  type ConcernsPageData,
} from "@/components/student/concerns-view";

export const metadata: Metadata = {
  title: "Concerns & Disputes",
  description: `Student concerns, disputes, and appeals for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentConcernsPage() {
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
        description="Your institutional student record must be provisioned before submitting concerns or viewing case notices."
      />
    );
  }

  const [
    { data: welfareRaw },
    { data: disputesRaw },
    { data: profileReqRaw },
    { data: noticesRaw },
    { data: decisionsRaw },
    { data: appealsRaw },
  ] = await Promise.all([
    supabase
      .from("welfare_checkins")
      .select("id, category, summary, status, created_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("attendance_disputes")
      .select("id, reason_category, status, resolution_notes, created_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("profile_change_requests")
      .select("id, reason, status, review_notes, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("notices")
      .select("id, title, body, issued_at, response_deadline")
      .eq("student_id", studentId)
      .order("issued_at", { ascending: false }),
    supabase
      .from("case_decisions")
      .select("id, verdict, rationale, decided_at")
      .eq("student_id", studentId)
      .eq("is_final", true)
      .order("decided_at", { ascending: false }),
    supabase
      .from("appeals")
      .select(
        "id, grounds, status, appellate_outcome, appellate_rationale, submitted_at"
      )
      .eq("student_id", studentId)
      .order("submitted_at", { ascending: false }),
  ]);

  const initialData: ConcernsPageData = {
    welfareConcerns: (
      (welfareRaw ?? []) as Array<{
        id: string;
        category: string;
        summary: string;
        status: string;
        created_at: string;
      }>
    ).map((w) => ({
      id: w.id,
      category: w.category,
      summary: w.summary,
      status: w.status,
      createdAt: w.created_at,
    })),
    attendanceDisputes: (
      (disputesRaw ?? []) as Array<{
        id: string;
        reason_category: string;
        status: string;
        resolution_notes: string | null;
        created_at: string;
      }>
    ).map((d) => ({
      id: d.id,
      reasonCategory: d.reason_category,
      status: d.status,
      resolutionNotes: d.resolution_notes,
      createdAt: d.created_at,
    })),
    profileRequests: (
      (profileReqRaw ?? []) as Array<{
        id: string;
        reason: string;
        status: string;
        review_notes: string | null;
        created_at: string;
      }>
    ).map((p) => ({
      id: p.id,
      reason: p.reason,
      status: p.status,
      reviewNotes: p.review_notes,
      createdAt: p.created_at,
    })),
    notices: (
      (noticesRaw ?? []) as Array<{
        id: string;
        title: string;
        body: string;
        issued_at: string;
        response_deadline: string | null;
      }>
    ).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      issuedAt: n.issued_at,
      responseDeadline: n.response_deadline,
    })),
    finalDecisions: (
      (decisionsRaw ?? []) as Array<{
        id: string;
        verdict: string;
        rationale: string;
        decided_at: string;
      }>
    ).map((d) => ({
      id: d.id,
      verdict: d.verdict,
      rationale: d.rationale,
      decidedAt: d.decided_at,
    })),
    appeals: (
      (appealsRaw ?? []) as Array<{
        id: string;
        grounds: string;
        status: string;
        appellate_outcome: string | null;
        appellate_rationale: string | null;
        submitted_at: string;
      }>
    ).map((a) => ({
      id: a.id,
      grounds: a.grounds,
      status: a.status,
      appellateOutcome: a.appellate_outcome,
      appellateRationale: a.appellate_rationale,
      submittedAt: a.submitted_at,
    })),
  };

  return <ConcernsView initialData={initialData} />;
}
