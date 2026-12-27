import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import { OpportunitiesBoardView } from "@/components/student/opportunities-board-view";
import {
  evaluateStudentEligibility,
  summarizeEligibilityCriteria,
  type EmploymentType,
  type OpportunityBoardItem,
} from "@/lib/student/opportunities-helpers";
import type { DriveTier, OpportunityCategory } from "@/types";

export const metadata: Metadata = {
  title: "Opportunities",
  description: `Campus-eligible internships and placement drives for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

async function loadStudentOpportunities(
  userId: string
): Promise<{ campusName: string; opportunities: OpportunityBoardItem[] } | null> {
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select(
      "id, campus_id, cgpa_verified, active_backlogs_count, is_final_year, is_placement_eligible, campuses(name)"
    )
    .eq("user_id", userId)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    campus_id: string;
    cgpa_verified: number | null;
    active_backlogs_count: number;
    is_final_year: boolean;
    is_placement_eligible: boolean;
    campuses?: { name?: string } | Array<{ name?: string }> | null;
  } | null;

  if (!reg) {
    return null;
  }

  const campusObj = Array.isArray(reg.campuses) ? reg.campuses[0] : reg.campuses;
  const campusName = campusObj?.name ?? "Your Campus";

  const [{ data: drivesRaw }, { data: appsRaw }, { data: bookmarksRaw }] =
    await Promise.all([
      supabase
        .from("placement_drives")
        .select(
          "id, company_id, title, role_title, location, employment_type, drive_tier, opportunity_category, fixed_ctc_inr, eligibility_criteria, application_deadline, created_at"
        )
        .eq("status", "published")
        .order("application_deadline", { ascending: true }),
      supabase
        .from("applications")
        .select("drive_id")
        .eq("student_id", reg.id),
      supabase
        .from("opportunity_bookmarks")
        .select("drive_id")
        .eq("student_id", reg.id),
    ]);

  const drives = (drivesRaw ?? []) as Array<{
    id: string;
    company_id: string;
    title: string;
    role_title: string;
    location: string | null;
    employment_type: EmploymentType;
    drive_tier: DriveTier;
    opportunity_category: OpportunityCategory;
    fixed_ctc_inr: number | null;
    eligibility_criteria: Record<string, unknown> | null;
    application_deadline: string;
    created_at: string;
  }>;

  const companyIds = Array.from(new Set(drives.map((d) => d.company_id)));
  const companyNameById = new Map<string, string>();
  if (companyIds.length > 0) {
    const admin = createAdminClient();
    const { data: companiesRaw } = await admin
      .from("companies")
      .select("id, name")
      .in("id", companyIds);
    for (const c of (companiesRaw ?? []) as Array<{ id: string; name: string }>) {
      companyNameById.set(c.id, c.name);
    }
  }

  const appliedDriveIds = new Set(
    ((appsRaw ?? []) as Array<{ drive_id: string }>).map((a) => a.drive_id)
  );
  const bookmarkedDriveIds = new Set(
    ((bookmarksRaw ?? []) as Array<{ drive_id: string }>).map((b) => b.drive_id)
  );

  const nowMs = Date.now();
  const opportunities: OpportunityBoardItem[] = drives.map((d) => {
    const elig = evaluateStudentEligibility(
      {
        isPlacementEligible: reg.is_placement_eligible,
        cgpaVerified: reg.cgpa_verified,
        activeBacklogsCount: reg.active_backlogs_count,
        isFinalYear: reg.is_final_year,
      },
      d.eligibility_criteria
    );

    return {
      id: d.id,
      title: d.title,
      companyName: companyNameById.get(d.company_id) ?? "Partner Company",
      roleTitle: d.role_title,
      location: d.location,
      employmentType: d.employment_type ?? "full_time",
      driveTier: d.drive_tier,
      opportunityCategory: d.opportunity_category,
      fixedCtcInr: d.fixed_ctc_inr !== null ? Number(d.fixed_ctc_inr) : null,
      applicationDeadline: d.application_deadline,
      eligibilitySummary: summarizeEligibilityCriteria(d.eligibility_criteria),
      isStudentEligible: elig.eligible,
      eligibilityReason: elig.reason,
      isExpired: new Date(d.application_deadline).getTime() < nowMs,
      hasApplied: appliedDriveIds.has(d.id),
      isBookmarked: bookmarkedDriveIds.has(d.id),
      createdAt: d.created_at,
    };
  });

  return { campusName, opportunities };
}

export default async function StudentOpportunitiesPage() {
  const user = await requireAuthenticatedUser();
  const result = await loadStudentOpportunities(user.id);

  if (!result) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before viewing campus placement drives."
      />
    );
  }

  return (
    <OpportunitiesBoardView
      campusName={result.campusName}
      initialOpportunities={result.opportunities}
    />
  );
}
