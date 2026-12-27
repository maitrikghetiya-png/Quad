import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  AchievementsView,
  type StudentAchievementItem,
} from "@/components/student/achievements-view";
import type { AchievementCategory } from "@/lib/validations/achievements";

export const metadata: Metadata = {
  title: "Achievements",
  description: `Student achievements and verification status for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentAchievementsPage() {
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
        description="Your institutional student record must be provisioned before managing achievements."
      />
    );
  }

  const { data: rowsRaw } = await supabase
    .from("student_achievements")
    .select(
      "id, category, title, issuer_or_organizer, achieved_on, description, external_url, proof_storage_key, verification_status, review_notes"
    )
    .eq("student_id", studentId)
    .order("achieved_on", { ascending: false });

  const initialAchievements: StudentAchievementItem[] = (
    (rowsRaw ?? []) as Array<{
      id: string;
      category: AchievementCategory;
      title: string;
      issuer_or_organizer: string | null;
      achieved_on: string;
      description: string | null;
      external_url: string | null;
      proof_storage_key: string | null;
      verification_status: "pending" | "verified" | "rejected";
      review_notes: string | null;
    }>
  ).map((r) => ({
    id: r.id,
    category: r.category,
    title: r.title,
    issuerOrOrganizer: r.issuer_or_organizer,
    achievedOn: r.achieved_on,
    description: r.description,
    externalUrl: r.external_url,
    proofStorageKey: r.proof_storage_key,
    verificationStatus: r.verification_status,
    reviewNotes: r.review_notes,
  }));

  return (
    <AchievementsView
      studentId={studentId}
      initialAchievements={initialAchievements}
    />
  );
}
