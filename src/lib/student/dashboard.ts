import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import type {
  AttendanceStatus,
  DriveTier,
  OpportunityCategory,
  TrustStanding,
} from "@/types";
import {
  calculateStudentProfileCompletion,
  type MissingProfileField,
} from "@/lib/profile/completion";
import {
  formatIstDateTime,
  summarizeApplicationStatuses,
  summarizeAttendanceRecords,
  type ApplicationStatusSummary,
  type AttendanceSummary,
} from "./dashboard-helpers";

export {
  formatIstDateTime,
  summarizeApplicationStatuses,
  summarizeAttendanceRecords,
  type ApplicationStatusSummary,
  type AttendanceSummary,
};

export interface ModuleState<T> {
  available: boolean;
  data: T;
  unavailableReason?: string;
}

export interface StudentDashboardIdentity {
  studentId: string;
  userId: string;
  fullName: string;
  rollNumber: string;
  officialEmail: string;
  campusId: string;
  campusName: string;
  campusCode: string;
  programmeName: string;
  batchName: string;
  academicYear: number | null;
  enrollmentStatus: string;
  academicStanding: string;
  verificationStatus: string;
  isPlacementEligible: boolean;
}

export interface ProfileCompletionSummary {
  percentage: number;
  status: string;
  missingRequiredFields: MissingProfileField[];
}

export interface VerifiedTrustScoreSummary {
  currentScore: number;
  standing: TrustStanding;
  lastCalculatedAt: string;
}

export interface EligibleOpportunityItem {
  id: string;
  title: string;
  roleTitle: string;
  driveTier: DriveTier;
  opportunityCategory: OpportunityCategory;
  applicationDeadline: string;
  companyName: string | null;
}

// Helpers imported from ./dashboard-helpers

export interface UpcomingEventItem {
  id: string;
  title: string;
  eventType: string;
  startsAt: string;
  endsAt: string;
  isMandatory: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: string;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  kind: "application" | "attendance" | "trust";
  title: string;
  detail: string;
  timestamp: string;
}

export interface AnnouncementItem {
  id: string;
  source: "campus_schedule" | "policy";
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface StudentDashboardData {
  identity: StudentDashboardIdentity | null;
  userEmail: string | null;
  profileCompletion: ModuleState<ProfileCompletionSummary>;
  trustScore: ModuleState<VerifiedTrustScoreSummary | null>;
  opportunities: ModuleState<EligibleOpportunityItem[]>;
  applicationSummary: ModuleState<ApplicationStatusSummary>;
  upcomingEvents: ModuleState<UpcomingEventItem[]>;
  attendanceSummary: ModuleState<AttendanceSummary>;
  notifications: ModuleState<NotificationItem[]>;
  recentActivity: ModuleState<ActivityItem[]>;
  announcements: ModuleState<AnnouncementItem[]>;
}

/**
 * Loads authenticated student dashboard data strictly from Supabase (RLS-enforced).
 * Never fabricates student records or computes Trust Scores in application code.
 */
export async function getStudentDashboardData(): Promise<StudentDashboardData> {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select(
      "id, user_id, campus_id, roll_number, official_email, full_name, academic_year, enrollment_status, academic_standing, verification_status, is_placement_eligible, campuses(name, code), programmes(name), batches(name)"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  const reg = registryRaw as {
    id: string;
    user_id: string;
    campus_id: string;
    roll_number: string;
    official_email: string;
    full_name: string;
    academic_year: number | null;
    enrollment_status: string;
    academic_standing: string;
    verification_status: string;
    is_placement_eligible: boolean;
    campuses?: { name?: string; code?: string } | Array<{ name?: string; code?: string }> | null;
    programmes?: { name?: string } | Array<{ name?: string }> | null;
    batches?: { name?: string } | Array<{ name?: string }> | null;
  } | null;

  const campusObj = Array.isArray(reg?.campuses) ? reg?.campuses[0] : reg?.campuses;
  const progObj = Array.isArray(reg?.programmes) ? reg?.programmes[0] : reg?.programmes;
  const batchObj = Array.isArray(reg?.batches) ? reg?.batches[0] : reg?.batches;

  const identity: StudentDashboardIdentity | null = reg
    ? {
        studentId: reg.id,
        userId: reg.user_id,
        fullName: reg.full_name,
        rollNumber: reg.roll_number,
        officialEmail: reg.official_email,
        campusId: reg.campus_id,
        campusName: campusObj?.name ?? "Unknown Campus",
        campusCode: campusObj?.code ?? "",
        programmeName: progObj?.name ?? "Programme Pending",
        batchName: batchObj?.name ?? "Batch Pending",
        academicYear: reg.academic_year,
        enrollmentStatus: reg.enrollment_status,
        academicStanding: reg.academic_standing,
        verificationStatus: reg.verification_status,
        isPlacementEligible: reg.is_placement_eligible,
      }
    : null;

  // Notifications & active global policy versions can load even if student_registry is pending
  const [notifResult, policyResult] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, title, body, category, action_url, read_at, created_at")
      .eq("recipient_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("policy_versions")
      .select("id, policy_code, version_label, title, effective_from")
      .eq("is_active", true)
      .order("effective_from", { ascending: false })
      .limit(3),
  ]);

  const notifications: ModuleState<NotificationItem[]> = notifResult.error
    ? {
        available: false,
        data: [],
        unavailableReason: "Notifications service is currently unavailable.",
      }
    : {
        available: true,
        data: ((notifResult.data ?? []) as Array<{
          id: string;
          title: string;
          body: string;
          category: string;
          action_url: string | null;
          read_at: string | null;
          created_at: string;
        }>).map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          category: n.category,
          actionUrl: n.action_url,
          readAt: n.read_at,
          createdAt: n.created_at,
        })),
      };

  const policyAnnouncements: AnnouncementItem[] = (
    (policyResult.data ?? []) as Array<{
      id: string;
      policy_code: string;
      version_label: string;
      title: string;
      effective_from: string;
    }>
  ).map((p) => ({
    id: `policy-${p.id}`,
    source: "policy",
    title: `${p.title} (${p.version_label})`,
    subtitle: `Effective ${formatIstDateTime(p.effective_from)}`,
    timestamp: p.effective_from,
  }));

  if (!identity) {
    return {
      identity: null,
      userEmail: user.email ?? null,
      profileCompletion: {
        available: false,
        data: { percentage: 0, status: "incomplete", missingRequiredFields: [] },
        unavailableReason:
          "Profile completion is available once your institutional student record is linked.",
      },
      trustScore: {
        available: false,
        data: null,
        unavailableReason:
          "Verified Trust Score service is available once your student record is provisioned.",
      },
      opportunities: {
        available: false,
        data: [],
        unavailableReason:
          "Campus-scoped opportunities require a linked student record.",
      },
      applicationSummary: {
        available: false,
        data: summarizeApplicationStatuses([]),
        unavailableReason:
          "Application tracking requires a linked student record.",
      },
      upcomingEvents: {
        available: false,
        data: [],
        unavailableReason:
          "Campus events require a linked student record.",
      },
      attendanceSummary: {
        available: false,
        data: summarizeAttendanceRecords([]),
        unavailableReason:
          "Attendance records require a linked student record.",
      },
      notifications,
      recentActivity: {
        available: true,
        data: [],
      },
      announcements: {
        available: !policyResult.error,
        data: policyAnnouncements,
      },
    };
  }

  const [
    profileRes,
    trustRes,
    drivesRes,
    appsRes,
    eventsRes,
    attendanceRes,
    schedulesRes,
    trustTxRes,
  ] = await Promise.all([
    supabase
      .from("student_profiles")
      .select(
        "contact_phone, bio, linkedin_url, skills_summary, active_cv_storage_key, career_interests, github_url, portfolio_url"
      )
      .eq("student_id", identity.studentId)
      .maybeSingle(),
    supabase
      .from("trust_accounts")
      .select("current_score, standing, last_calculated_at")
      .eq("student_id", identity.studentId)
      .maybeSingle(),
    supabase
      .from("placement_drives")
      .select(
        "id, title, role_title, drive_tier, opportunity_category, application_deadline, companies(name)"
      )
      .eq("status", "published")
      .gte("application_deadline", nowIso)
      .order("application_deadline", { ascending: true })
      .limit(5),
    supabase
      .from("applications")
      .select("id, status, submitted_at, placement_drives(title)")
      .eq("student_id", identity.studentId)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("events")
      .select("id, title, event_type, starts_at, ends_at, is_mandatory")
      .eq("campus_id", identity.campusId)
      .in("status", ["scheduled", "in_progress"])
      .gte("ends_at", nowIso)
      .order("starts_at", { ascending: true })
      .limit(5),
    supabase
      .from("attendance_records")
      .select("id, status, created_at, events(title)")
      .eq("student_id", identity.studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("campus_schedules")
      .select("id, title, schedule_type, starts_at")
      .eq("campus_id", identity.campusId)
      .gte("ends_at", nowIso)
      .order("starts_at", { ascending: true })
      .limit(3),
    supabase
      .from("trust_transactions")
      .select("id, transaction_type, reason, created_at")
      .eq("student_id", identity.studentId)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const profileRow = profileRes.data as {
    contact_phone?: string | null;
    bio?: string | null;
    linkedin_url?: string | null;
    skills_summary?: unknown;
    active_cv_storage_key?: string | null;
    career_interests?: unknown;
    github_url?: string | null;
    portfolio_url?: string | null;
  } | null;

  const computedCompletion = calculateStudentProfileCompletion({
    verificationStatus: identity.verificationStatus,
    contactPhone: profileRow?.contact_phone ?? null,
    bio: profileRow?.bio ?? null,
    linkedinUrl: profileRow?.linkedin_url ?? null,
    skillsSummary: profileRow?.skills_summary ?? [],
    activeCvStorageKey: profileRow?.active_cv_storage_key ?? null,
    careerInterests: profileRow?.career_interests ?? [],
    githubUrl: profileRow?.github_url ?? null,
    portfolioUrl: profileRow?.portfolio_url ?? null,
  });

  const profileCompletion: ModuleState<ProfileCompletionSummary> =
    profileRes.error
      ? {
          available: false,
          data: {
            percentage: 0,
            status: "incomplete",
            missingRequiredFields: [],
          },
          unavailableReason: "Profile completion service is unavailable.",
        }
      : {
          available: true,
          data: {
            percentage: computedCompletion.percentage,
            status: computedCompletion.status,
            missingRequiredFields: computedCompletion.missingRequiredFields,
          },
        };

  const trustRow = trustRes.data as {
    current_score?: number;
    standing?: TrustStanding;
    last_calculated_at?: string;
  } | null;

  const trustScore: ModuleState<VerifiedTrustScoreSummary | null> =
    trustRes.error
      ? {
          available: false,
          data: null,
          unavailableReason:
            "Verified Trust Score service is currently unavailable.",
        }
      : !trustRow
        ? {
            available: false,
            data: null,
            unavailableReason:
              "Your verified Trust Score account has not been provisioned yet.",
          }
        : {
            available: true,
            data: {
              currentScore: Number(trustRow.current_score),
              standing: trustRow.standing ?? "good_standing",
              lastCalculatedAt: trustRow.last_calculated_at ?? nowIso,
            },
          };

  const opportunities: ModuleState<EligibleOpportunityItem[]> = drivesRes.error
    ? {
        available: false,
        data: [],
        unavailableReason: "Opportunities service is currently unavailable.",
      }
    : {
        available: true,
        data: ((drivesRes.data ?? []) as Array<{
          id: string;
          title: string;
          role_title: string;
          drive_tier: DriveTier;
          opportunity_category: OpportunityCategory;
          application_deadline: string;
          companies?: { name?: string } | Array<{ name?: string }> | null;
        }>).map((d) => {
          const comp = Array.isArray(d.companies) ? d.companies[0] : d.companies;
          return {
            id: d.id,
            title: d.title,
            roleTitle: d.role_title,
            driveTier: d.drive_tier,
            opportunityCategory: d.opportunity_category,
            applicationDeadline: d.application_deadline,
            companyName: comp?.name ?? null,
          };
        }),
      };

  const appRows = (appsRes.data ?? []) as Array<{
    id: string;
    status: string;
    submitted_at: string;
    placement_drives?: { title?: string } | Array<{ title?: string }> | null;
  }>;

  const applicationSummary: ModuleState<ApplicationStatusSummary> =
    appsRes.error
      ? {
          available: false,
          data: summarizeApplicationStatuses([]),
          unavailableReason: "Applications service is currently unavailable.",
        }
      : {
          available: true,
          data: summarizeApplicationStatuses(appRows),
        };

  const upcomingEvents: ModuleState<UpcomingEventItem[]> = eventsRes.error
    ? {
        available: false,
        data: [],
        unavailableReason: "Campus events service is currently unavailable.",
      }
    : {
        available: true,
        data: ((eventsRes.data ?? []) as Array<{
          id: string;
          title: string;
          event_type: string;
          starts_at: string;
          ends_at: string;
          is_mandatory: boolean;
        }>).map((e) => ({
          id: e.id,
          title: e.title,
          eventType: e.event_type,
          startsAt: e.starts_at,
          endsAt: e.ends_at,
          isMandatory: e.is_mandatory,
        })),
      };

  const attRows = (attendanceRes.data ?? []) as Array<{
    id: string;
    status: AttendanceStatus;
    created_at: string;
    events?: { title?: string } | Array<{ title?: string }> | null;
  }>;

  const attendanceSummary: ModuleState<AttendanceSummary> =
    attendanceRes.error
      ? {
          available: false,
          data: summarizeAttendanceRecords([]),
          unavailableReason: "Attendance service is currently unavailable.",
        }
      : {
          available: true,
          data: summarizeAttendanceRecords(attRows),
        };

  const activityItems: ActivityItem[] = [
    ...appRows.slice(0, 3).map((a) => {
      const driveObj = Array.isArray(a.placement_drives)
        ? a.placement_drives[0]
        : a.placement_drives;
      return {
        id: `app-${a.id}`,
        kind: "application" as const,
        title: driveObj?.title ?? "Placement application",
        detail: `Status: ${a.status.replace("_", " ")}`,
        timestamp: a.submitted_at,
      };
    }),
    ...attRows.slice(0, 3).map((att) => {
      const evObj = Array.isArray(att.events) ? att.events[0] : att.events;
      return {
        id: `att-${att.id}`,
        kind: "attendance" as const,
        title: evObj?.title ?? "Campus session",
        detail: `Marked ${att.status.replace("_", " ")}`,
        timestamp: att.created_at,
      };
    }),
    ...((trustTxRes.data ?? []) as Array<{
      id: string;
      transaction_type: string;
      reason: string;
      created_at: string;
    }>).map((tx) => ({
      id: `tx-${tx.id}`,
      kind: "trust" as const,
      title: `Trust ledger: ${tx.transaction_type.replace("_", " ")}`,
      detail: tx.reason,
      timestamp: tx.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  const scheduleAnnouncements: AnnouncementItem[] = (
    (schedulesRes.data ?? []) as Array<{
      id: string;
      title: string;
      schedule_type: string;
      starts_at: string;
    }>
  ).map((s) => ({
    id: `sched-${s.id}`,
    source: "campus_schedule",
    title: s.title,
    subtitle: `${s.schedule_type} • ${formatIstDateTime(s.starts_at)}`,
    timestamp: s.starts_at,
  }));

  return {
    identity,
    userEmail: user.email ?? null,
    profileCompletion,
    trustScore,
    opportunities,
    applicationSummary,
    upcomingEvents,
    attendanceSummary,
    notifications,
    recentActivity: {
      available: true,
      data: activityItems,
    },
    announcements: {
      available: !schedulesRes.error || !policyResult.error,
      data: [...scheduleAnnouncements, ...policyAnnouncements].slice(0, 5),
    },
  };
}
