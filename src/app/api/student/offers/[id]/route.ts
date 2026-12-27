import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { evaluateOfferUpgradeEligibility } from "@/lib/student/offers-policy";

const offerDecisionSchema = z
  .object({
    decision: z.enum(["accepted", "declined"]),
  })
  .strict();

/**
 * PATCH /api/student/offers/[id]
 * Allows the owning student to accept or decline a pending, non-verbal offer
 * before its decision deadline, enforcing upgrade rules on fixed CTC.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    const { id } = await context.params;

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = offerDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid offer decision payload." },
        { status: 400 }
      );
    }

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    const studentId = (registry as { id?: string } | null)?.id;
    if (!studentId) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    const { data: offerRaw } = await supabase
      .from("offers")
      .select(
        "id, offer_status, is_verbal_only, fixed_ctc_inr, decision_deadline, is_upgrade_offer"
      )
      .eq("id", id)
      .eq("student_id", studentId)
      .maybeSingle();

    const offer = offerRaw as {
      id: string;
      offer_status: string;
      is_verbal_only: boolean;
      fixed_ctc_inr: number | null;
      decision_deadline: string | null;
      is_upgrade_offer: boolean;
    } | null;

    if (!offer) {
      return NextResponse.json(
        { error: "Offer not found or access denied." },
        { status: 404 }
      );
    }

    if (offer.is_verbal_only) {
      return NextResponse.json(
        {
          error:
            "Verbal offers are unconfirmed and cannot be accepted until written confirmation is verified.",
        },
        { status: 409 }
      );
    }

    if (offer.offer_status !== "pending") {
      return NextResponse.json(
        { error: "This offer has already been responded to or closed." },
        { status: 409 }
      );
    }

    if (
      offer.decision_deadline &&
      Date.now() > new Date(offer.decision_deadline).getTime()
    ) {
      return NextResponse.json(
        { error: "The offer response deadline has passed." },
        { status: 409 }
      );
    }

    if (parsed.data.decision === "accepted" && offer.is_upgrade_offer) {
      const { data: priorAccepted } = await supabase
        .from("offers")
        .select("fixed_ctc_inr")
        .eq("student_id", studentId)
        .eq("offer_status", "accepted")
        .neq("id", id);

      const maxPriorFixed = (
        (priorAccepted ?? []) as Array<{ fixed_ctc_inr: number | null }>
      ).reduce<number | null>((max, row) => {
        if (row.fixed_ctc_inr === null) return max;
        const val = Number(row.fixed_ctc_inr);
        return max === null || val > max ? val : max;
      }, null);

      const upgradeCheck = evaluateOfferUpgradeEligibility(
        maxPriorFixed,
        offer.fixed_ctc_inr !== null ? Number(offer.fixed_ctc_inr) : null
      );
      if (!upgradeCheck.eligible) {
        return NextResponse.json(
          { error: upgradeCheck.reason },
          { status: 403 }
        );
      }
    }

    const { data: updated, error } = await supabase
      .from("offers")
      .update({
        offer_status: parsed.data.decision,
        responded_at: new Date().toISOString(),
        updated_by: user.id,
      } as never)
      .eq("id", id)
      .eq("student_id", studentId)
      .select("id, offer_status, responded_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to record offer response." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, offer: updated });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to update offer." },
      { status: 500 }
    );
  }
}
