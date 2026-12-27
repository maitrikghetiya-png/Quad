import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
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
  PortalAccessDenied,
  PortalLoadingSkeleton,
} from "@/components/student/student-portal-states";
import { OpportunityApplyButton } from "@/components/student/opportunity-apply-button";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import {
  formatCompensationInr,
  summarizeEligibilityCriteria,
} from "@/lib/student/opportunities-helpers";
import { evaluateAuthoritativeDriveEligibility } from "@/lib/student/drive-eligibility";
import type { DriveTier, OpportunityCategory } from "@/types";

export const metadata: Metadata = {
  title: "Opportunity Details",
  description: `Placement drive details and eligibility for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === "string");
}

async function OpportunityDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuthenticatedUser();
  const { id: driveId } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select(
      "id, campus_id, verification_status, is_placement_eligible, cgpa_verified, active_backlogs_count, is_final_year, campuses(name)"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    campus_id: string;
    verification_status: string;
    is_placement_eligible: boolean;
    cgpa_verified: number | null;
    active_backlogs_count: number;
    is_final_year: boolean;
    campuses?: { name?: string } | Array<{ name?: string }> | null;
  } | null;

  if (!reg) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before viewing opportunity details."
      />
    );
  }

  const [
    { data: driveRaw },
    { data: targetCampusesRaw },
    { data: trustRaw },
    { data: pausesRaw },
    { data: existingAppRaw },
  ] = await Promise.all([
    supabase
      .from("placement_drives")
      .select(
        "id, company_id, campus_id, title, drive_tier, opportunity_category, role_title, location, employment_type, fixed_ctc_inr, eligibility_criteria, application_deadline, status, description, required_skills, selection_stages, required_documents, application_instructions"
      )
      .eq("id", driveId)
      .maybeSingle(),
    supabase
      .from("drive_target_campuses")
      .select("campus_id, campuses(name)")
      .eq("drive_id", driveId),
    supabase
      .from("trust_accounts")
      .select("current_score")
      .eq("student_id", reg.id)
      .maybeSingle(),
    supabase
      .from("pause_periods")
      .select("id")
      .eq("student_id", reg.id)
      .eq("status", "active")
      .limit(1),
    supabase
      .from("applications")
      .select("id, status, submitted_at")
      .eq("drive_id", driveId)
      .eq("student_id", reg.id)
      .maybeSingle(),
  ]);

  const drive = driveRaw as {
    id: string;
    company_id: string;
    campus_id: string | null;
    title: string;
    drive_tier: DriveTier;
    opportunity_category: OpportunityCategory;
    role_title: string;
    location: string | null;
    employment_type: string;
    fixed_ctc_inr: number | null;
    eligibility_criteria: Record<string, unknown> | null;
    application_deadline: string;
    status: string;
    description: string | null;
    required_skills: unknown;
    selection_stages: unknown;
    required_documents: unknown;
    application_instructions: string | null;
  } | null;

  if (!drive) {
    notFound();
  }

  // Project ONLY public company profile fields (never internal_crm_notes or company_contacts)
  const admin = createAdminClient();
  const { data: companyRaw } = await admin
    .from("companies")
    .select("name, industry, hq_location, website_url")
    .eq("id", drive.company_id)
    .maybeSingle();

  const company = companyRaw as {
    name?: string;
    industry?: string | null;
    hq_location?: string | null;
    website_url?: string | null;
  } | null;

  const targetCampuses = (
    (targetCampusesRaw ?? []) as Array<{
      campus_id: string;
      campuses?: { name?: string } | Array<{ name?: string }> | null;
    }>
  ).map((t) => {
    const c = Array.isArray(t.campuses) ? t.campuses[0] : t.campuses;
    return { id: t.campus_id, name: c?.name ?? "Campus" };
  });

  const evalResult = evaluateAuthoritativeDriveEligibility({
    driveStatus: drive.status,
    driveTier: drive.drive_tier,
    applicationDeadline: drive.application_deadline,
    driveCampusId: drive.campus_id,
    targetCampusIds: targetCampuses.map((t) => t.id),
    eligibilityCriteria: drive.eligibility_criteria,
    studentCampusId: reg.campus_id,
    verificationStatus: reg.verification_status,
    isPlacementEligible: reg.is_placement_eligible,
    cgpaVerified: reg.cgpa_verified,
    activeBacklogsCount: reg.active_backlogs_count,
    isFinalYear: reg.is_final_year,
    appliedTrustScore:
      trustRaw &&
      typeof (trustRaw as { current_score?: number }).current_score === "number"
        ? Number((trustRaw as { current_score: number }).current_score)
        : null,
    hasActivePause: (pausesRaw ?? []).length > 0,
    alreadyApplied: Boolean(existingAppRaw),
  });

  const requiredSkills = toStringArray(drive.required_skills);
  const selectionStages = toStringArray(drive.selection_stages);
  const requiredDocuments = toStringArray(drive.required_documents);
  const campusObj = Array.isArray(reg.campuses) ? reg.campuses[0] : reg.campuses;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            className="mb-2 -ml-2"
            render={<Link href="/student/opportunities" />}
          >
            <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
            Back to Opportunities
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {drive.role_title}
            </h1>
            <Badge variant="secondary" className="capitalize">
              {drive.drive_tier} Drive
            </Badge>
            <Badge variant="outline" className="capitalize">
              {drive.employment_type.replace("_", " ")}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {company?.name ?? "Partner Company"} • {drive.title}
          </p>
        </div>
      </div>

      {/* Authoritative Server-Side Eligibility Status */}
      <Card
        className={
          evalResult.status === "eligible"
            ? "border-primary/40"
            : "border-border"
        }
      >
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            {evalResult.status === "eligible" ? (
              <CheckCircle2 className="size-4 text-primary" />
            ) : (
              <AlertCircle className="size-4 text-muted-foreground" />
            )}
            <span>
              Eligibility Status:{" "}
              <span className="capitalize">{evalResult.status}</span>
            </span>
          </CardTitle>
          <CardDescription>
            Evaluated on the server using your verified institutional record and
            applied Trust Score.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {evalResult.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
          <OpportunityApplyButton
            driveId={drive.id}
            canApply={evalResult.canApply}
            alreadyApplied={Boolean(existingAppRaw)}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Description, Skills, Stages & Instructions */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Role Description & Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="whitespace-pre-line text-muted-foreground">
                {drive.description ??
                  "Official job description will be shared by the Placement Cell."}
              </p>

              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Required Skills
                </h2>
                {requiredSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No specific skill tags listed.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {requiredSkills.map((skill) => (
                      <Badge key={skill} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Selection Stages
                </h2>
                {selectionStages.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Selection stages will be announced by the company.
                  </p>
                ) : (
                  <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                    {selectionStages.map((stage, i) => (
                      <li key={i}>{stage}</li>
                    ))}
                  </ol>
                )}
              </div>

              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Required Documents
                </h2>
                {requiredDocuments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Standard verified CV in Document Centre.
                  </p>
                ) : (
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {requiredDocuments.map((doc, i) => (
                      <li key={i}>{doc}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Application Instructions
                </h2>
                <p className="text-muted-foreground">
                  {drive.application_instructions ??
                    "Ensure your personal profile and latest CV are updated before submitting your application."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: Company Profile, Criteria, Compensation, Deadlines */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="size-4" aria-hidden="true" />
                <span>Company Profile</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-medium">{company?.name ?? "Partner Company"}</p>
              {company?.industry && (
                <p className="text-xs text-muted-foreground">
                  Industry: {company.industry}
                </p>
              )}
              {company?.hq_location && (
                <p className="text-xs text-muted-foreground">
                  HQ: {company.hq_location}
                </p>
              )}
              {company?.website_url && (
                <a
                  href={company.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary underline underline-offset-4"
                >
                  <Globe className="size-3.5" aria-hidden="true" />
                  Company Website
                </a>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span>Drive Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground">Location</span>
                <p className="mt-0.5 flex items-center gap-1 font-medium text-sm">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {drive.location ?? "Not specified"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Compensation</span>
                <p className="mt-0.5 font-medium text-sm">
                  {formatCompensationInr(
                    drive.fixed_ctc_inr !== null
                      ? Number(drive.fixed_ctc_inr)
                      : null
                  )}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">
                  Application Deadline (IST)
                </span>
                <p className="mt-0.5 flex items-center gap-1 font-medium text-sm">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  {formatIstDateTime(drive.application_deadline)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Academic Criteria</span>
                <p className="mt-0.5 font-medium text-sm">
                  {summarizeEligibilityCriteria(drive.eligibility_criteria)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Campus Eligibility</span>
                <p className="mt-0.5 font-medium text-sm">
                  {targetCampuses.length > 0
                    ? targetCampuses.map((t) => t.name).join(", ")
                    : campusObj?.name ?? "Campus-specific"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function StudentOpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PortalLoadingSkeleton />}>
      <OpportunityDetailContent params={params} />
    </Suspense>
  );
}
