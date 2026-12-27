import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { computeDeclarationDeadline } from "@/lib/student/offers-policy";

const offCampusDeclarationSchema = z
  .object({
    companyName: z.string().trim().min(2).max(160),
    roleTitle: z.string().trim().min(2).max(160),
    issuedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
    fixedCtcInr: z.number().min(0).nullable().optional(),
    variableCtcInr: z.number().min(0).nullable().optional(),
    isVerbalOnly: z.boolean().default(false),
    joiningDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    joiningLocation: z.string().trim().max(160).nullable().optional(),
  })
  .strict();

/**
 * POST /api/student/offers
 * Allows a student to declare an off-campus employment offer.
 * Verbal offers are marked `unconfirmed`; written declarations are marked `pending_verification`.
 * Only authorized staff can mark `outcome_verification_status = 'verified'`.
 */
export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = offCampusDeclarationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid off-campus offer declaration.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id, campus_id")
      .eq("user_id", user.id)
      .maybeSingle();

    const reg = registry as { id: string; campus_id: string } | null;
    if (!reg) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    const issuedIso = `${parsed.data.issuedAt}T00:00:00.000Z`;
    const declarationDeadline = computeDeclarationDeadline(issuedIso);

    const { data: created, error } = await supabase
      .from("offers")
      .insert({
        student_id: reg.id,
        campus_id: reg.campus_id,
        offer_source: "off_campus",
        offer_type: "off_campus",
        declared_company_name: parsed.data.companyName,
        role_title: parsed.data.roleTitle,
        fixed_ctc_inr: parsed.data.fixedCtcInr ?? null,
        variable_ctc_inr: parsed.data.variableCtcInr ?? null,
        is_verbal_only: parsed.data.isVerbalOnly,
        outcome_verification_status: parsed.data.isVerbalOnly
          ? "unconfirmed"
          : "pending_verification",
        offer_status: "pending",
        issued_at: issuedIso,
        declaration_deadline: declarationDeadline,
        joining_date: parsed.data.joiningDate ?? null,
        joining_location: parsed.data.joiningLocation ?? null,
        created_by: user.id,
        updated_by: user.id,
      } as never)
      .select(
        "id, offer_type, declared_company_name, role_title, fixed_ctc_inr, variable_ctc_inr, is_verbal_only, outcome_verification_status, offer_status, issued_at, declaration_deadline"
      )
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to record off-campus offer declaration." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, offer: created }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to record off-campus offer declaration." },
      { status: 500 }
    );
  }
}
