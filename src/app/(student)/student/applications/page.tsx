import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, Clock, Send } from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PortalAccessDenied,
  PortalEmptyState,
} from "@/components/student/student-portal-states";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export const metadata: Metadata = {
  title: "My Applications",
  description: `Student placement applications and interview schedule for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentApplicationsPage() {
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
        description="Your institutional student record must be provisioned before viewing applications."
      />
    );
  }

  const [{ data: appsRaw }, { data: interviewsRaw }, { data: offersRaw }] =
    await Promise.all([
      supabase
        .from("applications")
        .select(
          "id, drive_id, status, submitted_at, placement_drives(title, role_title, company_id, drive_tier)"
        )
        .eq("student_id", studentId)
        .order("submitted_at", { ascending: false }),
      supabase
        .from("interviews")
        .select(
          "id, application_id, round_number, round_name, mode, scheduled_at, status"
        )
        .eq("student_id", studentId)
        .order("scheduled_at", { ascending: true }),
      supabase
        .from("offers")
        .select("id, application_id, offer_status")
        .eq("student_id", studentId),
    ]);

  const apps = (appsRaw ?? []) as Array<{
    id: string;
    drive_id: string;
    status: string;
    submitted_at: string;
    placement_drives?:
      | {
          title?: string;
          role_title?: string;
          company_id?: string;
          drive_tier?: string;
        }
      | Array<{
          title?: string;
          role_title?: string;
          company_id?: string;
          drive_tier?: string;
        }>
      | null;
  }>;

  const companyIds = Array.from(
    new Set(
      apps
        .map((a) => {
          const d = Array.isArray(a.placement_drives)
            ? a.placement_drives[0]
            : a.placement_drives;
          return d?.company_id;
        })
        .filter((id): id is string => Boolean(id))
    )
  );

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

  const interviews = (interviewsRaw ?? []) as Array<{
    id: string;
    application_id: string;
    round_number: number;
    round_name: string;
    mode: string;
    scheduled_at: string;
    status: string;
  }>;

  const offerStatusByAppId = new Map<string, string>();
  for (const o of (offersRaw ?? []) as Array<{
    application_id: string | null;
    offer_status: string;
  }>) {
    if (o.application_id) {
      offerStatusByAppId.set(o.application_id, o.offer_status);
    }
  }

  const nextInterviewByAppId = new Map<
    string,
    { roundName: string; scheduledAt: string; status: string }
  >();
  for (const iv of interviews) {
    if (!nextInterviewByAppId.has(iv.application_id)) {
      nextInterviewByAppId.set(iv.application_id, {
        roundName: `Round ${iv.round_number}: ${iv.round_name}`,
        scheduledAt: iv.scheduled_at,
        status: iv.status,
      });
    }
  }

  const pendingOfferCount = ((offersRaw ?? []) as Array<{ offer_status: string }>).filter(
    (o) => o.offer_status === "pending"
  ).length;
  const scheduledInterviewCount = interviews.filter(
    (i) => i.status === "scheduled"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            My Applications
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your submitted applications, interview rounds, and offer
            statuses.
          </p>
        </div>
        <Button
          size="sm"
          nativeButton={false}
          render={<Link href="/student/opportunities" />}
        >
          Browse Opportunities
        </Button>
      </div>

      {/* Required Action Reminders */}
      {(pendingOfferCount > 0 || scheduledInterviewCount > 0) && (
        <Card className="border-primary/30 bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4" aria-hidden="true" />
              <span>Action Reminders</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            {scheduledInterviewCount > 0 && (
              <p>
                • You have {scheduledInterviewCount} scheduled interview
                round(s). Review timings below in IST.
              </p>
            )}
            {pendingOfferCount > 0 && (
              <p>
                • You have {pendingOfferCount} pending offer(s) awaiting
                response in{" "}
                <Link
                  href="/student/offers"
                  className="font-medium text-primary underline underline-offset-4"
                >
                  Offers & Placements
                </Link>
                .
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {apps.length === 0 ? (
        <PortalEmptyState
          title="No applications submitted yet"
          description="Explore campus-eligible placement drives and submit your first application."
          ctaLabel="Browse Opportunities"
          ctaHref="/student/opportunities"
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="size-4" aria-hidden="true" />
              <span>Application History</span>
            </CardTitle>
            <CardDescription>
              Statuses are updated exclusively by authorized placement staff.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company & Role</TableHead>
                    <TableHead>Applied (IST)</TableHead>
                    <TableHead>Application Status</TableHead>
                    <TableHead>Interview Schedule</TableHead>
                    <TableHead>Offer Status</TableHead>
                    <TableHead className="text-right">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apps.map((app) => {
                    const driveObj = Array.isArray(app.placement_drives)
                      ? app.placement_drives[0]
                      : app.placement_drives;
                    const companyName = driveObj?.company_id
                      ? companyNameById.get(driveObj.company_id) ??
                        "Partner Company"
                      : "Partner Company";
                    const nextIv = nextInterviewByAppId.get(app.id);
                    const offerStatus = offerStatusByAppId.get(app.id);

                    return (
                      <TableRow key={app.id}>
                        <TableCell>
                          <p className="font-medium">
                            {driveObj?.role_title ?? "Role"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {companyName} • {driveObj?.title ?? "Drive"}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatIstDateTime(app.submitted_at)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {app.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {nextIv ? (
                            <span className="flex items-center gap-1">
                              <Calendar className="size-3.5 shrink-0" />
                              <span>
                                {nextIv.roundName} •{" "}
                                {formatIstDateTime(nextIv.scheduledAt)}
                              </span>
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>
                          {offerStatus ? (
                            <Badge variant="outline" className="capitalize">
                              {offerStatus}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={
                              <Link href={`/student/applications/${app.id}`} />
                            }
                          >
                            View Timeline
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
