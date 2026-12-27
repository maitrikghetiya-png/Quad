"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquareWarning,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export interface ConcernsPageData {
  welfareConcerns: Array<{
    id: string;
    category: string;
    summary: string;
    status: string;
    createdAt: string;
  }>;
  attendanceDisputes: Array<{
    id: string;
    reasonCategory: string;
    status: string;
    resolutionNotes: string | null;
    createdAt: string;
  }>;
  profileRequests: Array<{
    id: string;
    reason: string;
    status: string;
    reviewNotes: string | null;
    createdAt: string;
  }>;
  notices: Array<{
    id: string;
    title: string;
    body: string;
    issuedAt: string;
    responseDeadline: string | null;
  }>;
  finalDecisions: Array<{
    id: string;
    verdict: string;
    rationale: string;
    decidedAt: string;
  }>;
  appeals: Array<{
    id: string;
    grounds: string;
    status: string;
    appellateOutcome: string | null;
    appellateRationale: string | null;
    submittedAt: string;
  }>;
}

export function ConcernsView({ initialData }: { initialData: ConcernsPageData }) {
  const [concerns, setConcerns] = useState(initialData.welfareConcerns);
  const [appeals, setAppeals] = useState(initialData.appeals);

  const [concernCategory, setConcernCategory] = useState("wellbeing_support");
  const [concernSummary, setConcernSummary] = useState("");
  const [appealDecisionId, setAppealDecisionId] = useState(
    initialData.finalDecisions[0]?.id ?? ""
  );
  const [appealGrounds, setAppealGrounds] = useState("");
  const [submittingConcern, setSubmittingConcern] = useState(false);
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleConcernSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingConcern(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/concerns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "general_concern",
          category: concernCategory,
          summary: concernSummary.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        concern?: {
          id: string;
          category: string;
          status: string;
          created_at: string;
        };
      };
      if (!res.ok || !data.concern) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit concern.",
        });
        return;
      }

      setConcerns((prev) => [
        {
          id: data.concern!.id,
          category: data.concern!.category,
          summary: concernSummary.trim(),
          status: data.concern!.status,
          createdAt: data.concern!.created_at,
        },
        ...prev,
      ]);
      setConcernSummary("");
      setFeedback({
        type: "success",
        text: "Your confidential concern has been submitted to Student Success.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting concern.",
      });
    } finally {
      setSubmittingConcern(false);
    }
  }

  async function handleAppealSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!appealDecisionId) return;
    setSubmittingAppeal(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/concerns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "appeal",
          decisionId: appealDecisionId,
          grounds: appealGrounds.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        appeal?: { id: string; status: string; submitted_at: string };
      };
      if (!res.ok || !data.appeal) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit appeal.",
        });
        return;
      }

      setAppeals((prev) => [
        {
          id: data.appeal!.id,
          grounds: appealGrounds.trim(),
          status: data.appeal!.status,
          appellateOutcome: null,
          appellateRationale: null,
          submittedAt: data.appeal!.submitted_at,
        },
        ...prev,
      ]);
      setAppealGrounds("");
      setFeedback({
        type: "success",
        text: "Formal appeal submitted for independent Appeals Committee review.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting appeal.",
      });
    } finally {
      setSubmittingAppeal(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Concerns & Disputes
          </h1>
          <p className="text-sm text-muted-foreground">
            Submit confidential student concerns, track attendance & profile
            disputes, and file independent appeals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/student/attendance" />}
          >
            Attendance Disputes
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/student/academics" />}
          >
            Profile Corrections
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Raise General Student Concern */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquareWarning className="size-4" aria-hidden="true" />
            <span>Raise a Student Concern</span>
          </CardTitle>
          <CardDescription>
            Confidentially routed to Student Success. Never shared with partner
            companies or placement coordinators.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleConcernSubmit} className="space-y-4">
            <div className="space-y-1.5 sm:max-w-xs">
              <Label htmlFor="concernCat">Category</Label>
              <Select
                value={concernCategory}
                onValueChange={(v) => v && setConcernCategory(v)}
              >
                <SelectTrigger id="concernCat">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wellbeing_support">
                    Wellbeing & Support
                  </SelectItem>
                  <SelectItem value="placement_concern">
                    Placement Process Concern
                  </SelectItem>
                  <SelectItem value="trust_score_query">
                    Trust Score Dispute / Query
                  </SelectItem>
                  <SelectItem value="speaking_up">Speaking Up</SelectItem>
                  <SelectItem value="other">Other Concern</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="concernSummary">Summary</Label>
              <Textarea
                id="concernSummary"
                required
                minLength={10}
                rows={3}
                value={concernSummary}
                onChange={(e) => setConcernSummary(e.target.value)}
                placeholder="Describe your concern or Trust Score query (minimum 10 characters)"
              />
            </div>

            <Button type="submit" disabled={submittingConcern}>
              {submittingConcern ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                "Submit Concern"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Active Requests & Responses */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Submitted Concerns</CardTitle>
          </CardHeader>
          <CardContent>
            {concerns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No concerns submitted.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {concerns.map((c) => (
                  <li key={c.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="capitalize">
                        {c.category.replace("_", " ")}
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {c.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm">{c.summary}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatIstDateTime(c.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Attendance & Profile Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {initialData.attendanceDisputes.length === 0 &&
            initialData.profileRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No attendance disputes or profile correction requests.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {initialData.attendanceDisputes.map((d) => (
                  <li key={d.id} className="space-y-0.5 py-2 first:pt-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium capitalize">
                        Attendance: {d.reasonCategory.replace("_", " ")}
                      </p>
                      <Badge variant="secondary" className="capitalize">
                        {d.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {d.resolutionNotes && (
                      <p className="text-xs text-muted-foreground">
                        Response: {d.resolutionNotes}
                      </p>
                    )}
                  </li>
                ))}
                {initialData.profileRequests.map((p) => (
                  <li key={p.id} className="space-y-0.5 py-2 last:pb-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{p.reason}</p>
                      <Badge variant="secondary" className="capitalize">
                        {p.status}
                      </Badge>
                    </div>
                    {p.reviewNotes && (
                      <p className="text-xs text-muted-foreground">
                        Response: {p.reviewNotes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Conduct Notices, Final Decisions & Appeals */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <span>Formal Notices, Decisions & Independent Appeals</span>
          </CardTitle>
          <CardDescription>
            Shows only your own formal notices, finalized decisions, and appeal
            outcomes. Confidential panel deliberations are never exposed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {initialData.notices.length === 0 &&
          initialData.finalDecisions.length === 0 &&
          appeals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No formal conduct notices or appeals on your record.
            </p>
          ) : (
            <>
              {initialData.notices.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase text-muted-foreground">
                    Formal Notices
                  </h2>
                  <ul className="divide-y divide-border">
                    {initialData.notices.map((n) => (
                      <li key={n.id} className="py-2 text-sm">
                        <p className="font-medium">{n.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {n.body}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Issued {formatIstDateTime(n.issuedAt)}
                          {n.responseDeadline
                            ? ` • Response Deadline: ${formatIstDateTime(n.responseDeadline)}`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {initialData.finalDecisions.length > 0 && (
                <form
                  onSubmit={handleAppealSubmit}
                  className="space-y-3 rounded-lg border border-border p-4"
                >
                  <h2 className="text-sm font-medium">
                    Submit Formal Appeal Against Finalized Decision
                  </h2>
                  <div className="space-y-1.5">
                    <Label htmlFor="appealDecision">Decision</Label>
                    <Select
                      value={appealDecisionId}
                      onValueChange={(v) => v && setAppealDecisionId(v)}
                    >
                      <SelectTrigger id="appealDecision">
                        <SelectValue placeholder="Select decision" />
                      </SelectTrigger>
                      <SelectContent>
                        {initialData.finalDecisions.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.verdict} ({formatIstDateTime(d.decidedAt)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="appealGrounds">Grounds for Appeal</Label>
                    <Textarea
                      id="appealGrounds"
                      required
                      minLength={15}
                      rows={3}
                      value={appealGrounds}
                      onChange={(e) => setAppealGrounds(e.target.value)}
                      placeholder="State the grounds for independent appellate review (min 15 characters)"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={submittingAppeal}>
                    {submittingAppeal ? "Submitting..." : "Submit Appeal"}
                  </Button>
                </form>
              )}

              {appeals.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase text-muted-foreground">
                    Appeals History
                  </h2>
                  <ul className="divide-y divide-border">
                    {appeals.map((a) => (
                      <li key={a.id} className="space-y-1 py-2 text-sm">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="capitalize">
                            {a.status.replace("_", " ")}
                          </Badge>
                          {a.appellateOutcome && (
                            <Badge variant="secondary" className="capitalize">
                              Outcome: {a.appellateOutcome}
                            </Badge>
                          )}
                        </div>
                        <p>{a.grounds}</p>
                        {a.appellateRationale && (
                          <p className="text-xs text-muted-foreground">
                            Official Response: {a.appellateRationale}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
