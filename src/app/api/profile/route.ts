import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import {
  staffSelfUpdateSchema,
  studentSelfUpdateSchema,
} from "@/lib/validations/profile";
import { calculateStudentProfileCompletion } from "@/lib/profile/completion";

/**
 * GET /api/profile
 * Returns the authenticated, email-verified user's own profile (student or staff).
 * Never exposes private conduct, welfare, or internal staff notes.
 */
export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    const [{ data: registry }, { data: staffProfile }] = await Promise.all([
      supabase
        .from("student_registry")
        .select(
          "id, campus_id, programme_id, batch_id, roll_number, official_email, full_name, academic_year, enrollment_status, academic_standing, is_final_year, is_placement_eligible, verification_status, verified_at"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("staff_profiles")
        .select(
          "id, user_id, campus_id, staff_category, employee_code, designation, department, office_location, work_phone, bio, verification_status, verified_at"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (registry) {
      const studentId = (registry as { id: string }).id;
      const { data: studentProfile } = await supabase
        .from("student_profiles")
        .select(
          "id, student_id, campus_id, preferred_name, bio, linkedin_url, github_url, portfolio_url, skills_summary, career_interests, avatar_storage_key, contact_phone, alternate_email, emergency_contact_name, emergency_contact_phone, public_showcase_consent, profile_completion_status, profile_completion_percentage, active_cv_storage_key, updated_at"
        )
        .eq("student_id", studentId)
        .maybeSingle();

      return NextResponse.json({
        profileType: "student",
        institutionalRecord: registry,
        personalProfile: studentProfile ?? null,
      });
    }

    if (staffProfile) {
      return NextResponse.json({
        profileType: "staff",
        staffProfile,
      });
    }

    return NextResponse.json({
      profileType: "unassigned",
      userId: user.id,
      email: user.email,
    });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to load profile." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/profile
 * Allows authenticated, email-verified users to update ONLY permitted personal fields.
 * Strictly rejects any verified institutional fields via `.strict()` Zod schemas.
 */
export async function PATCH(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id, campus_id, verification_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (registry) {
      const parsed = studentSelfUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              "Only permitted personal profile fields may be updated. Institutional fields require staff approval.",
            details: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const studentId = (registry as { id: string }).id;
      const campusId = (registry as { campus_id: string }).campus_id;
      const verificationStatus = (
        registry as { verification_status?: string | null }
      ).verification_status;

      const { data: existingProfile } = await supabase
        .from("student_profiles")
        .select(
          "contact_phone, bio, linkedin_url, skills_summary, career_interests, github_url, portfolio_url, active_cv_storage_key"
        )
        .eq("student_id", studentId)
        .maybeSingle();

      const nextPhone =
        parsed.data.contactPhone !== undefined
          ? parsed.data.contactPhone
          : (existingProfile as { contact_phone?: string | null } | null)
              ?.contact_phone ?? null;
      const nextBio =
        parsed.data.bio !== undefined
          ? parsed.data.bio
          : (existingProfile as { bio?: string | null } | null)?.bio ?? null;
      const nextLinkedin =
        parsed.data.linkedinUrl !== undefined
          ? parsed.data.linkedinUrl || null
          : (existingProfile as { linkedin_url?: string | null } | null)
              ?.linkedin_url ?? null;
      const nextSkills =
        parsed.data.skillsSummary !== undefined
          ? parsed.data.skillsSummary
          : (existingProfile as { skills_summary?: unknown } | null)
              ?.skills_summary ?? [];
      const nextInterests =
        parsed.data.careerInterests !== undefined
          ? parsed.data.careerInterests
          : (existingProfile as { career_interests?: unknown } | null)
              ?.career_interests ?? [];
      const nextGithub =
        parsed.data.githubUrl !== undefined
          ? parsed.data.githubUrl || null
          : (existingProfile as { github_url?: string | null } | null)
              ?.github_url ?? null;
      const nextPortfolio =
        parsed.data.portfolioUrl !== undefined
          ? parsed.data.portfolioUrl || null
          : (existingProfile as { portfolio_url?: string | null } | null)
              ?.portfolio_url ?? null;
      const existingCv =
        (existingProfile as { active_cv_storage_key?: string | null } | null)
          ?.active_cv_storage_key ?? null;

      const completion = calculateStudentProfileCompletion({
        verificationStatus,
        contactPhone: nextPhone,
        bio: nextBio,
        linkedinUrl: nextLinkedin,
        skillsSummary: nextSkills,
        activeCvStorageKey: existingCv,
        careerInterests: nextInterests,
        githubUrl: nextGithub,
        portfolioUrl: nextPortfolio,
      });

      const updatePayload: Record<string, unknown> = {
        student_id: studentId,
        campus_id: campusId,
        updated_by: user.id,
        profile_completion_percentage: completion.percentage,
        profile_completion_status: completion.status,
      };

      if (parsed.data.preferredName !== undefined) {
        updatePayload.preferred_name = parsed.data.preferredName;
      }
      if (parsed.data.bio !== undefined) {
        updatePayload.bio = parsed.data.bio;
      }
      if (parsed.data.linkedinUrl !== undefined) {
        updatePayload.linkedin_url = parsed.data.linkedinUrl || null;
      }
      if (parsed.data.githubUrl !== undefined) {
        updatePayload.github_url = parsed.data.githubUrl || null;
      }
      if (parsed.data.portfolioUrl !== undefined) {
        updatePayload.portfolio_url = parsed.data.portfolioUrl || null;
      }
      if (parsed.data.skillsSummary !== undefined) {
        updatePayload.skills_summary = parsed.data.skillsSummary;
      }
      if (parsed.data.careerInterests !== undefined) {
        updatePayload.career_interests = parsed.data.careerInterests;
      }
      if (parsed.data.contactPhone !== undefined) {
        updatePayload.contact_phone = parsed.data.contactPhone;
      }
      if (parsed.data.alternateEmail !== undefined) {
        updatePayload.alternate_email = parsed.data.alternateEmail;
      }
      if (parsed.data.emergencyContactName !== undefined) {
        updatePayload.emergency_contact_name =
          parsed.data.emergencyContactName;
      }
      if (parsed.data.emergencyContactPhone !== undefined) {
        updatePayload.emergency_contact_phone =
          parsed.data.emergencyContactPhone;
      }
      if (parsed.data.publicShowcaseConsent !== undefined) {
        updatePayload.public_showcase_consent =
          parsed.data.publicShowcaseConsent;
      }

      const { data: updated, error: upsertError } = await supabase
        .from("student_profiles")
        .upsert(updatePayload as never, { onConflict: "student_id" })
        .select(
          "id, student_id, campus_id, preferred_name, bio, linkedin_url, github_url, portfolio_url, skills_summary, career_interests, avatar_storage_key, contact_phone, alternate_email, emergency_contact_name, emergency_contact_phone, public_showcase_consent, profile_completion_status, profile_completion_percentage, updated_at"
        )
        .single();

      if (upsertError) {
        return NextResponse.json(
          { error: "Unable to save student profile." },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, profile: updated, completion });
    }

    const { data: staffProfile } = await supabase
      .from("staff_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (staffProfile) {
      const parsed = staffSelfUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              "Only permitted staff contact fields may be updated directly.",
            details: parsed.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const staffUpdate: Record<string, unknown> = { updated_by: user.id };
      if (parsed.data.workPhone !== undefined) {
        staffUpdate.work_phone = parsed.data.workPhone;
      }
      if (parsed.data.officeLocation !== undefined) {
        staffUpdate.office_location = parsed.data.officeLocation;
      }
      if (parsed.data.bio !== undefined) {
        staffUpdate.bio = parsed.data.bio;
      }

      const { data: updatedStaff, error: staffError } = await supabase
        .from("staff_profiles")
        .update(staffUpdate as never)
        .eq("user_id", user.id)
        .select(
          "id, user_id, campus_id, staff_category, employee_code, designation, department, office_location, work_phone, bio, verification_status, verified_at"
        )
        .single();

      if (staffError) {
        return NextResponse.json(
          { error: "Unable to save staff profile." },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, staffProfile: updatedStaff });
    }

    return NextResponse.json(
      { error: "No student or staff profile record found for this account." },
      { status: 404 }
    );
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
