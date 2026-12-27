import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  StudentProfileView,
  type StudentProfilePageData,
} from "@/components/student/student-profile-view";

export const metadata: Metadata = {
  title: "My Profile",
  description: `Student profile management for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentProfilePage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select(
      "id, roll_number, official_email, full_name, academic_year, verification_status, campuses(name), programmes(name), batches(name)"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    roll_number: string;
    official_email: string;
    full_name: string;
    academic_year: number | null;
    verification_status: string;
    campuses?: { name?: string } | Array<{ name?: string }> | null;
    programmes?: { name?: string } | Array<{ name?: string }> | null;
    batches?: { name?: string } | Array<{ name?: string }> | null;
  } | null;

  if (!reg) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before you can edit your personal student profile."
      />
    );
  }

  const { data: profileRaw } = await supabase
    .from("student_profiles")
    .select(
      "preferred_name, bio, contact_phone, alternate_email, emergency_contact_name, emergency_contact_phone, linkedin_url, github_url, portfolio_url, skills_summary, career_interests, active_cv_storage_key, profile_completion_percentage, profile_completion_status, updated_at"
    )
    .eq("student_id", reg.id)
    .maybeSingle();

  const prof = profileRaw as {
    preferred_name?: string | null;
    bio?: string | null;
    contact_phone?: string | null;
    alternate_email?: string | null;
    emergency_contact_name?: string | null;
    emergency_contact_phone?: string | null;
    linkedin_url?: string | null;
    github_url?: string | null;
    portfolio_url?: string | null;
    skills_summary?: unknown;
    career_interests?: unknown;
    active_cv_storage_key?: string | null;
    profile_completion_percentage?: number | null;
    profile_completion_status?: string | null;
    updated_at?: string | null;
  } | null;

  const campusObj = Array.isArray(reg.campuses) ? reg.campuses[0] : reg.campuses;
  const progObj = Array.isArray(reg.programmes)
    ? reg.programmes[0]
    : reg.programmes;
  const batchObj = Array.isArray(reg.batches) ? reg.batches[0] : reg.batches;

  const pageData: StudentProfilePageData = {
    institutional: {
      id: reg.id,
      fullName: reg.full_name,
      rollNumber: reg.roll_number,
      officialEmail: reg.official_email,
      campusName: campusObj?.name ?? "Unknown Campus",
      programmeName: progObj?.name ?? "Unknown Programme",
      batchName: batchObj?.name ?? "Unknown Batch",
      academicYear: reg.academic_year,
      verificationStatus: reg.verification_status,
    },
    personal: {
      preferredName: prof?.preferred_name ?? "",
      bio: prof?.bio ?? "",
      contactPhone: prof?.contact_phone ?? "",
      alternateEmail: prof?.alternate_email ?? "",
      emergencyContactName: prof?.emergency_contact_name ?? "",
      emergencyContactPhone: prof?.emergency_contact_phone ?? "",
      linkedinUrl: prof?.linkedin_url ?? "",
      githubUrl: prof?.github_url ?? "",
      portfolioUrl: prof?.portfolio_url ?? "",
      skills: Array.isArray(prof?.skills_summary)
        ? prof.skills_summary.filter((s): s is string => typeof s === "string")
        : [],
      careerInterests: Array.isArray(prof?.career_interests)
        ? prof.career_interests.filter((s): s is string => typeof s === "string")
        : [],
      activeCvStorageKey: prof?.active_cv_storage_key ?? null,
      completionPercentage: prof?.profile_completion_percentage ?? 0,
      completionStatus: prof?.profile_completion_status ?? "incomplete",
      updatedAt: prof?.updated_at ?? null,
    },
  };

  return <StudentProfileView initialData={pageData} />;
}
