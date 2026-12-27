import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CheckCircle2, Clock } from "lucide-react";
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
  PortalAccessDenied,
  PortalLoadingSkeleton,
} from "@/components/student/student-portal-states";
import { ApplicationWithdrawButton } from "@/components/student/application-withdraw-button";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export const metadata: Metadata = {
  title: "Application Details",
  description: `Application status timeline and interviews for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

async function ApplicationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuthenticatedUser();
  const { id } = await params;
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
        description="Your institutional student record must be provisioned before viewing application details."
      />
    );
  }

  const { data: appRaw } = await supabase
    .from("applications")
    .select(
      "id, drive_id, status, submitted_at, withdrawn_at, placement_drives(title, role_title, company_id, drive_tier)"
    )
    .eq("id", id)
    .eq("student_id", studentId)
    .maybeSingle();

  const app = appRaw as {
    id: string;
    drive_id: string;
    status: string;
    submitted_at: string;
    withdrawn_at: string | null;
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
  } | null;

  if (!app) {
    notFound();
  }

  const driveObj = Array.isArray(app.placement_drives)
    ? app.placement_drives[0]
    : app.placement_drives;

  let companyName = "Partner Company";
  if (driveObj?.company_id) {
    const admin = createAdminClient();
    const { data: comp } = await admin
      .from("companies")
      .select("name")
      .eq("id", driveObj.company_id)
      .maybeSingle();
    if (comp && typeof (comp as { name?: string }).name === "string") {
      companyName = (comp as { name: string }).name;
    }
  }

  const [{ data: historyRaw }, { data: interviewsRaw }, { data: offerRaw }] =
    await Promise.all([
      supabase
        .from("application_status_history")
        .select("id, previous_status, new_status, changed_at")
        .eq("application_id", app.id)
        .order("changed_at", { ascending: true }),
      supabase
        .from("interviews")
        .select(
          "id, round_number, round_name, mode, scheduled_at, ends_at, location_or_meeting_ref, status"
        )
        .eq("application_id", app.id)
        .order("round_number", { ascending: true }),
      supabase
        .from("offers")
        .select("id, offer_status, issued_at, decision_deadline")
        .eq("application_id", app.id)
        .maybeSingle(),
    ]);

  const history = (historyRaw ?? []) as Array<{
    id: string;
    previous_status: string | null;
    new_status: string;
    changed_at: string;
  }>;

  const interviews = (interviewsRaw ?? []) as Array<{
    id: string;
    round_number: number;
    round_name: string;
    mode: string;
    scheduled_at: string;
    ends_at: string | null;
    location_or_meeting_ref: string | null;
    status: string;
  }>;

  const offer = offerRaw as {
    id: string;
    offer_status: string;
    issued_at: string;
    decision_deadline: string | null;
  } | null;

  return (
    <div className="space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          className="mb-2 -ml-2"
          render={<Link href="/student/applications" />}
        >
          <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
          Back to Applications
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {driveObj?.role_title ?? "Application Details"}
          </h1>
          <Badge variant="secondary" className="capitalize">
            {app.status.replace("_", " ")}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {companyName} • {driveObj?.title ?? "Placement Drive"} • Submitted{" "}
          {formatIstDateTime(app.submitted_at)}
        </p>
      </div>

      <ApplicationWithdrawButton
        applicationId={app.id}
        canWithdraw={app.status === "submitted" || app.status === "shortlisted"}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4" aria-hidden="true" />
              <span>Status Timeline</span>
            </CardTitle>
            <CardDescription>
              Authoritative status history recorded by the backend.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="size-4 text-primary" />
                <span>
                  Submitted ({formatIstDateTime(app.submitted_at)})
                </span>
              </div>
            ) : (
              <ol className="space-y-3 border-l border-border pl-4">
                {history.map((h) => (
                  <li key={h.id} className="space-y-0.5 text-sm">
                    <p className="font-medium capitalize">
                      {h.new_status.replace("_", " ")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatIstDateTime(h.changed_at)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {/* Interview Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4" aria-hidden="true" />
              <span>Interview Schedule</span>
            </CardTitle>
            <CardDescription>
              Round timings displayed in Asia/Kolkata (IST).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {interviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No interview rounds scheduled yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {interviews.map((iv) => (
                  <li
                    key={iv.id}
                    className="space-y-1 py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">
                        Round {iv.round_number}: {iv.round_name}
                      </p>
                      <Badge variant="outline" className="capitalize">
                        {iv.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatIstDateTime(iv.scheduled_at)} • Mode:{" "}
                      <span className="capitalize">
                        {iv.mode.replace("_", " ")}
                      </span>
                    </p>
                    {iv.location_or_meeting_ref && (
                      <p className="text-xs text-muted-foreground">
                        Venue / Link: {iv.location_or_meeting_ref}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {offer && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Offer Status</CardTitle>
            <CardDescription>
              Issued {formatIstDateTime(offer.issued_at)}
              {offer.decision_deadline
                ? ` • Response Deadline: ${formatIstDateTime(offer.decision_deadline)}`
                : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Badge variant="secondary" className="capitalize">
              {offer.offer_status}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/student/offers" />}
            >
              Manage Offer
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function StudentApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PortalLoadingSkeleton />}>
      <ApplicationDetailContent params={params} />
    </Suspense>
  );
}
