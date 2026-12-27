import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Megaphone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatIstDateTime,
  type StudentDashboardData,
} from "@/lib/student/dashboard";

function UnavailableNotice({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-muted/40 p-3 text-xs text-muted-foreground">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function formatStandingLabel(standing: string): string {
  return standing
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function StudentDashboardView({
  data,
}: {
  data: StudentDashboardData;
}) {
  const { identity } = data;

  return (
    <div className="space-y-6">
      {/* 1. Welcome section with student name and campus */}
      <section aria-label="Welcome" className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome, {identity?.fullName ?? data.userEmail ?? "Student"}
            </h1>
            <Badge variant="secondary" className="gap-1">
              <MapPin className="size-3" aria-hidden="true" />
              <span>{identity?.campusName ?? "Campus Pending"}</span>
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {identity
              ? `${identity.programmeName} • ${identity.batchName} • Roll No: ${identity.rollNumber}`
              : "Your institutional student record is not yet linked to your account. Contact your campus administrator if this persists."}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/student/profile" />}
          >
            My Profile
          </Button>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href="/student/opportunities" />}
          >
            Browse Opportunities
          </Button>
        </div>
      </section>

      {/* Top 4 KPI Cards: Profile Completion, Academic Info, Trust Score, Attendance */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 2. Profile completion percentage */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Profile Completion</CardDescription>
              <UserCheck className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">
              {data.profileCompletion.available
                ? `${data.profileCompletion.data.percentage}%`
                : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.profileCompletion.available ? (
              <>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${data.profileCompletion.data.percentage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground capitalize">
                  Status: {data.profileCompletion.data.status.replace("_", " ")}
                </p>
                {data.profileCompletion.data.missingRequiredFields.length > 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Missing:{" "}
                    {data.profileCompletion.data.missingRequiredFields
                      .slice(0, 2)
                      .map((f) => f.label)
                      .join(", ")}
                    {data.profileCompletion.data.missingRequiredFields.length > 2
                      ? ` +${data.profileCompletion.data.missingRequiredFields.length - 2} more`
                      : ""}
                  </p>
                )}
              </>
            ) : (
              <UnavailableNotice
                message={
                  data.profileCompletion.unavailableReason ??
                  "Profile completion unavailable."
                }
              />
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Link
              href="/student/profile"
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Update profile
            </Link>
          </CardFooter>
        </Card>

        {/* 3. Current academic information */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Academic Standing</CardDescription>
              <GraduationCap className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl capitalize">
              {identity ? identity.academicStanding.replace("_", " ") : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {identity ? (
              <>
                <p>
                  Year:{" "}
                  <span className="font-medium text-foreground">
                    {identity.academicYear ? `Year ${identity.academicYear}` : "—"}
                  </span>
                </p>
                <p>
                  Verification:{" "}
                  <span className="font-medium capitalize text-foreground">
                    {identity.verificationStatus}
                  </span>
                </p>
              </>
            ) : (
              <UnavailableNotice message="Academic record not yet linked." />
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Link
              href="/student/academics"
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Academic details
            </Link>
          </CardFooter>
        </Card>

        {/* 4. Current Trust Score and standing (verified server data only) */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Verified Trust Score</CardDescription>
              <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">
              {data.trustScore.available && data.trustScore.data
                ? data.trustScore.data.currentScore
                : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {data.trustScore.available && data.trustScore.data ? (
              <>
                <Badge variant="outline">
                  {formatStandingLabel(data.trustScore.data.standing)}
                </Badge>
                <p className="pt-1">
                  Updated {formatIstDateTime(data.trustScore.data.lastCalculatedAt)}
                </p>
              </>
            ) : (
              <UnavailableNotice
                message={
                  data.trustScore.unavailableReason ??
                  "Verified Trust Score service is unavailable."
                }
              />
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Link
              href="/student/trust-score"
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              View ledger
            </Link>
          </CardFooter>
        </Card>

        {/* 8. Attendance summary */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Attendance Summary</CardDescription>
              <CheckCircle2 className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">
              {data.attendanceSummary.available
                ? `${data.attendanceSummary.data.present} Present`
                : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.attendanceSummary.available ? (
              <p>
                Late: {data.attendanceSummary.data.lateEntry} • Early Exit:{" "}
                {data.attendanceSummary.data.earlyExit} • Absent:{" "}
                {data.attendanceSummary.data.absent}
              </p>
            ) : (
              <UnavailableNotice
                message={
                  data.attendanceSummary.unavailableReason ??
                  "Attendance summary unavailable."
                }
              />
            )}
          </CardContent>
          <CardFooter className="pt-0">
            <Link
              href="/student/attendance"
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Attendance & disputes
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Middle Grid: Eligible Opportunities + Application Status Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 5. Active eligible opportunities */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase className="size-4" aria-hidden="true" />
                  <span>Active Eligible Opportunities</span>
                </CardTitle>
                <CardDescription>
                  Published placement drives for {identity?.campusName ?? "your campus"}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/student/opportunities" />}
              >
                View all
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!data.opportunities.available ? (
              <UnavailableNotice
                message={
                  data.opportunities.unavailableReason ??
                  "Opportunities service unavailable."
                }
              />
            ) : data.opportunities.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active published drives for your campus right now.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {data.opportunities.data.map((drive) => (
                  <li
                    key={drive.id}
                    className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {drive.title} — {drive.roleTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {drive.companyName ?? "Partner Company"} • Deadline:{" "}
                        {formatIstDateTime(drive.applicationDeadline)}
                      </p>
                    </div>
                    <Badge variant="secondary" className="w-fit capitalize">
                      {drive.driveTier}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 6. Application status summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Application Summary</CardTitle>
            <CardDescription>Your current drive pipeline</CardDescription>
          </CardHeader>
          <CardContent>
            {!data.applicationSummary.available ? (
              <UnavailableNotice
                message={
                  data.applicationSummary.unavailableReason ??
                  "Applications service unavailable."
                }
              />
            ) : data.applicationSummary.data.total === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have not submitted any applications yet.
              </p>
            ) : (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-muted/50 p-2.5">
                  <dt className="text-xs text-muted-foreground">Submitted</dt>
                  <dd className="text-lg font-semibold">
                    {data.applicationSummary.data.submitted}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-2.5">
                  <dt className="text-xs text-muted-foreground">Shortlisted</dt>
                  <dd className="text-lg font-semibold">
                    {data.applicationSummary.data.shortlisted}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-2.5">
                  <dt className="text-xs text-muted-foreground">In Interview</dt>
                  <dd className="text-lg font-semibold">
                    {data.applicationSummary.data.inInterview}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-2.5">
                  <dt className="text-xs text-muted-foreground">Offered</dt>
                  <dd className="text-lg font-semibold">
                    {data.applicationSummary.data.offered}
                  </dd>
                </div>
              </dl>
            )}
          </CardContent>
          <CardFooter>
            <Link
              href="/student/applications"
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Manage applications
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Bottom Grid: Upcoming Events, Latest Notifications, Recent Activity, Announcements */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* 7. Upcoming events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4" aria-hidden="true" />
              <span>Upcoming Events</span>
            </CardTitle>
            <CardDescription>Campus sessions & schedules (IST)</CardDescription>
          </CardHeader>
          <CardContent>
            {!data.upcomingEvents.available ? (
              <UnavailableNotice
                message={
                  data.upcomingEvents.unavailableReason ??
                  "Events service unavailable."
                }
              />
            ) : data.upcomingEvents.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No upcoming campus events scheduled.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.upcomingEvents.data.map((ev) => (
                  <li key={ev.id} className="flex items-start justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">{ev.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatIstDateTime(ev.startsAt)}
                      </p>
                    </div>
                    <Badge variant={ev.isMandatory ? "default" : "outline"}>
                      {ev.isMandatory ? "Mandatory" : "Opt-in"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 9. Latest notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="size-4" aria-hidden="true" />
                <span>Latest Notifications</span>
              </CardTitle>
              <Link
                href="/student/notifications"
                className="text-xs font-medium text-primary underline underline-offset-4"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!data.notifications.available ? (
              <UnavailableNotice
                message={
                  data.notifications.unavailableReason ??
                  "Notifications unavailable."
                }
              />
            ) : data.notifications.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You are all caught up — no notifications yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.notifications.data.map((n) => (
                  <li key={n.id} className="space-y-0.5 text-sm">
                    <div className="flex items-center gap-2">
                      {!n.readAt && (
                        <span className="size-2 rounded-full bg-primary" aria-label="Unread" />
                      )}
                      <p className="font-medium">{n.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatIstDateTime(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 10. Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4" aria-hidden="true" />
              <span>Recent Activity</span>
            </CardTitle>
            <CardDescription>
              Latest applications, attendance, and verified ledger updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentActivity.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No recent portal activity recorded yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.recentActivity.data.map((act) => (
                  <li key={act.id} className="flex items-start justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">{act.title}</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        {act.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatIstDateTime(act.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 11. Important announcements */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="size-4" aria-hidden="true" />
              <span>Important Announcements</span>
            </CardTitle>
            <CardDescription>
              Campus schedules and active institutional policy updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!data.announcements.available ? (
              <UnavailableNotice message="Announcements are currently unavailable." />
            ) : data.announcements.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active campus schedules or policy announcements at this time.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.announcements.data.map((ann) => (
                  <li key={ann.id} className="space-y-0.5 text-sm">
                    <p className="font-medium">{ann.title}</p>
                    <p className="text-xs text-muted-foreground">{ann.subtitle}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
