"use client";

import { useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Loader2,
  Plus,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AchievementCategory } from "@/lib/validations/achievements";

export interface StudentAchievementItem {
  id: string;
  category: AchievementCategory;
  title: string;
  issuerOrOrganizer: string | null;
  achievedOn: string;
  description: string | null;
  externalUrl: string | null;
  proofStorageKey: string | null;
  verificationStatus: "pending" | "verified" | "rejected";
  reviewNotes: string | null;
}

const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  hackathon_participation: "Hackathon Participation",
  hackathon_win: "Hackathon Win",
  certification: "Certification",
  technical_project: "Technical Project",
  internship: "Internship",
  competition: "Competition",
  leadership: "Leadership Activity",
  research_publication: "Research & Publication",
};

export function AchievementsView({
  studentId,
  initialAchievements,
}: {
  studentId: string;
  initialAchievements: StudentAchievementItem[];
}) {
  const [items, setItems] =
    useState<StudentAchievementItem[]>(initialAchievements);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<AchievementCategory>(
    "hackathon_participation"
  );
  const [title, setTitle] = useState("");
  const [issuerOrOrganizer, setIssuerOrOrganizer] = useState("");
  const [achievedOn, setAchievedOn] = useState("");
  const [description, setDescription] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const verifiedAchievements = items.filter(
    (i) => i.verificationStatus === "verified"
  );

  function startEdit(item: StudentAchievementItem) {
    setEditingId(item.id);
    setCategory(item.category);
    setTitle(item.title);
    setIssuerOrOrganizer(item.issuerOrOrganizer ?? "");
    setAchievedOn(item.achievedOn);
    setDescription(item.description ?? "");
    setExternalUrl(item.externalUrl ?? "");
    setProofFile(null);
    setFeedback(null);
  }

  function resetForm() {
    setEditingId(null);
    setCategory("hackathon_participation");
    setTitle("");
    setIssuerOrOrganizer("");
    setAchievedOn("");
    setDescription("");
    setExternalUrl("");
    setProofFile(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      let proofStorageKey: string | undefined;
      if (proofFile) {
        const fd = new FormData();
        fd.append("category", "certificate");
        fd.append("ownerEntityId", studentId);
        fd.append("file", proofFile);
        const upRes = await fetch("/api/storage/upload", {
          method: "POST",
          body: fd,
        });
        const upData = (await upRes.json()) as {
          objectKey?: string;
          error?: string;
        };
        if (!upRes.ok || !upData.objectKey) {
          setFeedback({
            type: "error",
            text: upData.error ?? "Unable to upload achievement proof.",
          });
          setSubmitting(false);
          return;
        }
        proofStorageKey = upData.objectKey;
      }

      const payload: Record<string, unknown> = {
        category,
        title: title.trim(),
        issuerOrOrganizer: issuerOrOrganizer.trim() || null,
        achievedOn,
        description: description.trim() || null,
        externalUrl: externalUrl.trim() || null,
      };
      if (proofStorageKey) {
        payload.proofStorageKey = proofStorageKey;
      }

      const res = await fetch(
        editingId
          ? `/api/student/achievements/${editingId}`
          : "/api/student/achievements",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await res.json()) as {
        error?: string;
        achievement?: {
          id: string;
          category: AchievementCategory;
          title: string;
          issuer_or_organizer: string | null;
          achieved_on: string;
          description: string | null;
          external_url: string | null;
          proof_storage_key: string | null;
          verification_status: "pending" | "verified" | "rejected";
          review_notes?: string | null;
        };
      };

      if (!res.ok || !data.achievement) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to save achievement.",
        });
        return;
      }

      const saved: StudentAchievementItem = {
        id: data.achievement.id,
        category: data.achievement.category,
        title: data.achievement.title,
        issuerOrOrganizer: data.achievement.issuer_or_organizer,
        achievedOn: data.achievement.achieved_on,
        description: data.achievement.description,
        externalUrl: data.achievement.external_url,
        proofStorageKey: data.achievement.proof_storage_key,
        verificationStatus: data.achievement.verification_status,
        reviewNotes: data.achievement.review_notes ?? null,
      };

      setItems((prev) =>
        editingId
          ? prev.map((p) => (p.id === editingId ? saved : p))
          : [saved, ...prev]
      );
      resetForm();
      setFeedback({
        type: "success",
        text: editingId
          ? "Pending achievement updated."
          : "Achievement submitted with Pending verification status.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving achievement.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Achievements</h1>
        <p className="text-sm text-muted-foreground">
          Submit hackathons, certifications, projects, internships,
          competitions, leadership, and research. Submissions remain Pending
          until verified by authorized campus staff.
        </p>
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

      {/* Add / Edit Pending Achievement Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-4" aria-hidden="true" />
            <span>
              {editingId ? "Edit Pending Submission" : "Add Achievement"}
            </span>
          </CardTitle>
          <CardDescription>
            Supporting proof files are stored privately and never exposed
            publicly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="achCategory">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => v && setCategory(v as AchievementCategory)}
              >
                <SelectTrigger id="achCategory">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="achTitle">Title</Label>
              <Input
                id="achTitle"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Smart India Hackathon Finalist"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="achIssuer">Issuer / Organizer</Label>
              <Input
                id="achIssuer"
                value={issuerOrOrganizer}
                onChange={(e) => setIssuerOrOrganizer(e.target.value)}
                placeholder="Organization or conference name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="achDate">Date Achieved</Label>
              <Input
                id="achDate"
                type="date"
                required
                value={achievedOn}
                onChange={(e) => setAchievedOn(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="achUrl">Reference URL (optional)</Label>
              <Input
                id="achUrl"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="achProof">
                Supporting Proof (PDF/PNG/JPEG, optional)
              </Label>
              <Input
                id="achProof"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="achDesc">Description (optional)</Label>
              <Textarea
                id="achDesc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of outcome or contribution"
              />
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : editingId ? (
                  "Update Pending Submission"
                ) : (
                  "Submit Achievement"
                )}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Approved / Verified Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Award className="size-4" aria-hidden="true" />
            <span>Approved Achievements ({verifiedAchievements.length})</span>
          </CardTitle>
          <CardDescription>
            Achievements verified by authorized campus staff.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {verifiedAchievements.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No staff-verified achievements yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {verifiedAchievements.map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{a.title}</p>
                    <Badge variant="default">Verified</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[a.category]} •{" "}
                    {a.issuerOrOrganizer ?? "Self-reported"} • {a.achievedOn}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* All Submissions & Verification Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Submissions</CardTitle>
          <CardDescription>
            Only Pending submissions can be edited.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You have not submitted any achievements yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{a.title}</p>
                      <Badge
                        variant={
                          a.verificationStatus === "verified"
                            ? "default"
                            : "outline"
                        }
                        className="capitalize"
                      >
                        {a.verificationStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {CATEGORY_LABELS[a.category]} •{" "}
                      {a.issuerOrOrganizer ?? "—"} • {a.achievedOn}
                    </p>
                    {a.reviewNotes && (
                      <p className="text-xs text-muted-foreground">
                        Staff note: {a.reviewNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {a.externalUrl && (
                      <a
                        href={a.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary underline underline-offset-4"
                      >
                        <ExternalLink className="size-3.5" />
                        Link
                      </a>
                    )}
                    {a.verificationStatus === "pending" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(a)}
                      >
                        <Edit2 className="mr-1 size-3.5" />
                        Edit
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
