import type { Metadata } from "next";
import { GraduationCap, Lock } from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import { AcademicCorrectionDialog } from "@/components/student/academic-correction-dialog";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export const metadata: Metadata = {
  title: "Academic Information",
  description: `Verified institutional academic record for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentAcademicsPage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select(
      "id, campus_id, batch_id, roll_number, full_name, academic_year, enrollment_status, academic_standing, verification_status, verified_at, campuses(name, code), programmes(name, code, degree_level, department), batches(name, code, intake_year, graduation_year)"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    campus_id: string;
    batch_id: string;
    roll_number: string;
    full_name: string;
    academic_year: number | null;
    enrollment_status: string;
    academic_standing: string;
    verification_status: string;
    verified_at: string | null;
    campuses?:
      | { name?: string; code?: string }
      | Array<{ name?: string; code?: string }>
      | null;
    programmes?:
      | {
          name?: string;
          code?: string;
          degree_level?: string;
          department?: string | null;
        }
      | Array<{
          name?: string;
          code?: string;
          degree_level?: string;
          department?: string | null;
        }>
      | null;
    batches?:
      | {
          name?: string;
          code?: string;
          intake_year?: number;
          graduation_year?: number;
        }
      | Array<{
          name?: string;
          code?: string;
          intake_year?: number;
          graduation_year?: number;
        }>
      | null;
  } | null;

  if (!reg) {
    return (
      <PortalAccessDenied
        title="Academic record not yet linked"
        description="Your institutional student record has not been provisioned yet. Contact your campus administration desk."
      />
    );
  }

  const campusObj = Array.isArray(reg.campuses) ? reg.campuses[0] : reg.campuses;
  const progObj = Array.isArray(reg.programmes)
    ? reg.programmes[0]
    : reg.programmes;
  const batchObj = Array.isArray(reg.batches) ? reg.batches[0] : reg.batches;

  const [{ data: termRaw }, { data: requestsRaw }] = await Promise.all([
    supabase
      .from("academic_terms")
      .select("id, name, term_number, start_date, end_date")
      .eq("campus_id", reg.campus_id)
      .eq("is_current", true)
      .or(`batch_id.eq.${reg.batch_id},batch_id.is.null`)
      .order("term_number", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("profile_change_requests")
      .select("id, status, reason, created_at, review_notes")
      .eq("user_id", user.id)
      .eq("target_profile_type", "student")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const term = termRaw as {
    name?: string;
    term_number?: number;
  } | null;

  const requests = (requestsRaw ?? []) as Array<{
    id: string;
    status: string;
    reason: string;
    created_at: string;
    review_notes: string | null;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Academic Information
          </h1>
          <p className="text-sm text-muted-foreground">
            Read-only institutional record for {reg.full_name} across Quad AI
            campuses.
          </p>
        </div>
        <AcademicCorrectionDialog />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="size-4" aria-hidden="true" />
                <span>Institutional Academic Record</span>
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 pt-1">
                <Lock className="size-3.5" aria-hidden="true" />
                <span>
                  Managed exclusively by Faculty / Academic Administration
                </span>
              </CardDescription>
            </div>
            <Badge variant="outline" className="capitalize">
              Verification: {reg.verification_status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Student ID</dt>
              <dd className="mt-1 font-medium">{reg.roll_number}</dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Campus</dt>
              <dd className="mt-1 font-medium">
                {campusObj?.name ?? "Unavailable"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Programme</dt>
              <dd className="mt-1 font-medium">
                {progObj?.name ?? "Unavailable"}
                {progObj?.degree_level ? ` (${progObj.degree_level})` : ""}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Department</dt>
              <dd className="mt-1 font-medium">
                {progObj?.department ?? "Not yet assigned"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Batch</dt>
              <dd className="mt-1 font-medium">
                {batchObj?.name ?? "Unavailable"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Admission Year</dt>
              <dd className="mt-1 font-medium">
                {batchObj?.intake_year ?? "Unavailable"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">
                Current Academic Year
              </dt>
              <dd className="mt-1 font-medium">
                {reg.academic_year ? `Year ${reg.academic_year}` : "Not set"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Semester</dt>
              <dd className="mt-1 font-medium">
                {term?.name
                  ? `${term.name}${term.term_number ? ` (Term ${term.term_number})` : ""}`
                  : "Not yet configured for campus"}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Academic Status</dt>
              <dd className="mt-1 font-medium capitalize">
                {reg.academic_standing.replace("_", " ")} •{" "}
                {reg.enrollment_status.replace("_", " ")}
              </dd>
            </div>

            <div className="rounded-lg border border-border p-3 sm:col-span-2 lg:col-span-3">
              <dt className="text-xs text-muted-foreground">
                Verification Status
              </dt>
              <dd className="mt-1 font-medium capitalize">
                {reg.verification_status}
                {reg.verified_at
                  ? ` (Verified ${formatIstDateTime(reg.verified_at)})`
                  : ""}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Institutional Correction Requests
          </CardTitle>
          <CardDescription>
            Status of your submitted academic or identity correction requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No institutional correction requests submitted.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {requests.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium">{r.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      Submitted {formatIstDateTime(r.created_at)}
                      {r.review_notes ? ` • Review: ${r.review_notes}` : ""}
                    </p>
                  </div>
                  <Badge variant="secondary" className="w-fit capitalize">
                    {r.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
