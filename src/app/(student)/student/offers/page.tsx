import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { createAdminClient } from "@/lib/supabase/admin";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  OffersView,
  type StudentOfferRow,
} from "@/components/student/offers-view";

export const metadata: Metadata = {
  title: "Offers & Placements",
  description: `Student placement offers and off-campus declarations for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentOffersPage() {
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
        description="Your institutional student record must be provisioned before viewing offers and placements."
      />
    );
  }

  const { data: offersRaw } = await supabase
    .from("offers")
    .select(
      "id, company_id, declared_company_name, role_title, offer_type, offer_source, offer_status, outcome_verification_status, is_verbal_only, fixed_ctc_inr, variable_ctc_inr, issued_at, decision_deadline, declaration_deadline, joining_date, joining_location, is_upgrade_offer, applications(placement_drives(role_title))"
    )
    .eq("student_id", studentId)
    .order("issued_at", { ascending: false });

  const rawRows = (offersRaw ?? []) as Array<{
    id: string;
    company_id: string | null;
    declared_company_name: string | null;
    role_title: string | null;
    offer_type: StudentOfferRow["offerType"];
    offer_source: string;
    offer_status: string;
    outcome_verification_status: string;
    is_verbal_only: boolean;
    fixed_ctc_inr: number | null;
    variable_ctc_inr: number | null;
    issued_at: string;
    decision_deadline: string | null;
    declaration_deadline: string | null;
    joining_date: string | null;
    joining_location: string | null;
    is_upgrade_offer: boolean;
    applications?:
      | {
          placement_drives?:
            | { role_title?: string }
            | Array<{ role_title?: string }>
            | null;
        }
      | Array<{
          placement_drives?:
            | { role_title?: string }
            | Array<{ role_title?: string }>
            | null;
        }>
      | null;
  }>;

  const companyIds = Array.from(
    new Set(rawRows.map((r) => r.company_id).filter((id): id is string => Boolean(id)))
  );
  const companyNameById = new Map<string, string>();
  if (companyIds.length > 0) {
    const admin = createAdminClient();
    const { data: comps } = await admin
      .from("companies")
      .select("id, name")
      .in("id", companyIds);
    for (const c of (comps ?? []) as Array<{ id: string; name: string }>) {
      companyNameById.set(c.id, c.name);
    }
  }

  const offers: StudentOfferRow[] = rawRows.map((r) => {
    const appObj = Array.isArray(r.applications)
      ? r.applications[0]
      : r.applications;
    const driveObj = Array.isArray(appObj?.placement_drives)
      ? appObj?.placement_drives[0]
      : appObj?.placement_drives;

    return {
      id: r.id,
      companyName:
        (r.company_id ? companyNameById.get(r.company_id) : null) ??
        r.declared_company_name ??
        "Partner Company",
      roleTitle: r.role_title ?? driveObj?.role_title ?? "Placement Role",
      offerType: r.offer_type,
      offerStatus: r.offer_status,
      outcomeVerificationStatus: r.outcome_verification_status,
      isVerbalOnly: r.is_verbal_only,
      fixedCtcInr: r.fixed_ctc_inr !== null ? Number(r.fixed_ctc_inr) : null,
      variableCtcInr:
        r.variable_ctc_inr !== null ? Number(r.variable_ctc_inr) : null,
      issuedAt: r.issued_at,
      decisionDeadline: r.decision_deadline,
      declarationDeadline: r.declaration_deadline,
      joiningDate: r.joining_date,
      joiningLocation: r.joining_location,
      isUpgradeOffer: r.is_upgrade_offer,
    };
  });

  return <OffersView initialOffers={offers} />;
}
