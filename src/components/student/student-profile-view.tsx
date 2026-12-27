"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Lock, User } from "lucide-react";
import { calculateStudentProfileCompletion } from "@/lib/profile/completion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Textarea } from "@/components/ui/textarea";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export interface StudentProfilePageData {
  institutional: {
    id: string;
    fullName: string;
    rollNumber: string;
    officialEmail: string;
    campusName: string;
    programmeName: string;
    batchName: string;
    academicYear: number | null;
    verificationStatus: string;
  };
  personal: {
    preferredName: string;
    bio: string;
    contactPhone: string;
    alternateEmail: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    skills: string[];
    careerInterests: string[];
    activeCvStorageKey: string | null;
    completionPercentage: number;
    completionStatus: string;
    updatedAt: string | null;
  };
}

function parseTagList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function StudentProfileView({
  initialData,
}: {
  initialData: StudentProfilePageData;
}) {
  const { institutional } = initialData;
  const [preferredName, setPreferredName] = useState(
    initialData.personal.preferredName
  );
  const [bio, setBio] = useState(initialData.personal.bio);
  const [contactPhone, setContactPhone] = useState(
    initialData.personal.contactPhone
  );
  const [alternateEmail, setAlternateEmail] = useState(
    initialData.personal.alternateEmail
  );
  const [emergencyContactName, setEmergencyContactName] = useState(
    initialData.personal.emergencyContactName
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    initialData.personal.emergencyContactPhone
  );
  const [linkedinUrl, setLinkedinUrl] = useState(
    initialData.personal.linkedinUrl
  );
  const [githubUrl, setGithubUrl] = useState(initialData.personal.githubUrl);
  const [portfolioUrl, setPortfolioUrl] = useState(
    initialData.personal.portfolioUrl
  );
  const [skillsText, setSkillsText] = useState(
    initialData.personal.skills.join(", ")
  );
  const [interestsText, setInterestsText] = useState(
    initialData.personal.careerInterests.join(", ")
  );
  const liveCompletion = calculateStudentProfileCompletion({
    verificationStatus: institutional.verificationStatus,
    contactPhone,
    bio,
    linkedinUrl,
    skillsSummary: parseTagList(skillsText),
    activeCvStorageKey: initialData.personal.activeCvStorageKey,
    careerInterests: parseTagList(interestsText),
    githubUrl,
    portfolioUrl,
  });

  const [completionPct, setCompletionPct] = useState(
    liveCompletion.percentage
  );
  const [updatedAt, setUpdatedAt] = useState(initialData.personal.updatedAt);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const initials = institutional.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredName: preferredName.trim() || null,
          bio: bio.trim() || null,
          contactPhone: contactPhone.trim() || null,
          alternateEmail: alternateEmail.trim() || null,
          emergencyContactName: emergencyContactName.trim() || null,
          emergencyContactPhone: emergencyContactPhone.trim() || null,
          linkedinUrl: linkedinUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
          portfolioUrl: portfolioUrl.trim() || null,
          skillsSummary: parseTagList(skillsText),
          careerInterests: parseTagList(interestsText),
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        details?: Record<string, string[] | undefined>;
        profile?: {
          profile_completion_percentage?: number;
          updated_at?: string;
        };
      };

      if (!response.ok) {
        const firstDetail = payload.details
          ? Object.values(payload.details).flat().find(Boolean)
          : undefined;
        setSaveMessage({
          type: "error",
          text:
            firstDetail ??
            payload.error ??
            "Unable to save profile. Please review your inputs.",
        });
        return;
      }

      if (typeof payload.profile?.profile_completion_percentage === "number") {
        setCompletionPct(payload.profile.profile_completion_percentage);
      }
      if (payload.profile?.updated_at) {
        setUpdatedAt(payload.profile.updated_at);
      }

      setSaveMessage({
        type: "success",
        text: "Personal profile updated successfully.",
      });
    } catch {
      setSaveMessage({
        type: "error",
        text: "Network error while saving profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">
            Manage your personal contact and career details. Verified
            institutional fields are read-only.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">Completion: {completionPct}%</Badge>
          <span>
            Last updated:{" "}
            {updatedAt ? formatIstDateTime(updatedAt) : "Not yet saved"}
          </span>
        </div>
      </div>

      {/* Profile Completion Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Profile Completion ({liveCompletion.percentage}%)
              </CardTitle>
              <CardDescription>
                {liveCompletion.completedRequiredCount} of{" "}
                {liveCompletion.totalRequiredCount} required items completed.
                Optional fields do not affect your required percentage.
              </CardDescription>
            </div>
            <Badge variant="outline" className="capitalize">
              {liveCompletion.status.replace("_", " ")}
            </Badge>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${liveCompletion.percentage}%` }}
            />
          </div>
        </CardHeader>
        {(liveCompletion.missingRequiredFields.length > 0 ||
          liveCompletion.missingOptionalFields.length > 0) && (
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-foreground">
                Missing Required Fields
              </p>
              {liveCompletion.missingRequiredFields.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  All required fields are complete.
                </p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {liveCompletion.missingRequiredFields.map((f) => (
                    <li
                      key={f.key}
                      className="flex items-center justify-between gap-2 text-muted-foreground"
                    >
                      <span>
                        {f.label} ({f.reason})
                      </span>
                      <Link
                        href={f.href}
                        className="font-medium text-primary underline underline-offset-4"
                      >
                        Complete
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-foreground">
                Optional Fields
              </p>
              {liveCompletion.missingOptionalFields.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  All optional fields are complete.
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {liveCompletion.missingOptionalFields.map((f) => (
                    <li key={f.key}>{f.label} (Optional)</li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Institutional Read-Only Details + Profile Photo Status */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="size-4" aria-hidden="true" />
              <span>Profile Photograph</span>
            </CardTitle>
            <CardDescription>
              Institutional identity avatar
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <Avatar className="size-20">
              <AvatarFallback className="text-lg font-semibold">
                {initials || "ST"}
              </AvatarFallback>
            </Avatar>
            <p className="text-xs text-muted-foreground">
              Profile photograph uploads are managed by institutional verification
              policy and are currently read-only.
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Verified Institutional Record</span>
                </CardTitle>
                <CardDescription>
                  Locked to prevent unauthorized changes to Student ID, Campus,
                  or Academic cohort.
                </CardDescription>
              </div>
              <Badge variant="outline" className="capitalize">
                {institutional.verificationStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Full Name</dt>
                <dd className="font-medium">{institutional.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Student ID</dt>
                <dd className="font-medium">{institutional.rollNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Campus</dt>
                <dd className="font-medium">{institutional.campusName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Programme</dt>
                <dd className="font-medium">{institutional.programmeName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Batch</dt>
                <dd className="font-medium">{institutional.batchName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Academic Year</dt>
                <dd className="font-medium">
                  {institutional.academicYear
                    ? `Year ${institutional.academicYear}`
                    : "—"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Editable Personal, Contact, Skills & Links Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {saveMessage && (
          <div
            role={saveMessage.type === "error" ? "alert" : "status"}
            className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
              saveMessage.type === "error"
                ? "border-destructive/40 bg-destructive/10 text-destructive"
                : "border-border bg-muted/50 text-foreground"
            }`}
          >
            {saveMessage.type === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{saveMessage.text}</span>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Personal & Contact Details</CardTitle>
            <CardDescription>
              Keep your preferred name, bio, and contact information up to date.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="preferredName">Preferred Name</Label>
              <Input
                id="preferredName"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder="Optional preferred name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contactPhone">Contact Phone</Label>
              <Input
                id="contactPhone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="alternateEmail">Alternate Email</Label>
              <Input
                id="alternateEmail"
                type="email"
                value={alternateEmail}
                onChange={(e) => setAlternateEmail(e.target.value)}
                placeholder="personal@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="emergencyContactName">Emergency Contact Name</Label>
              <Input
                id="emergencyContactName"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Parent / Guardian name"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="emergencyContactPhone">Emergency Contact Phone</Label>
              <Input
                id="emergencyContactPhone"
                type="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bio">Career Bio</Label>
              <Textarea
                id="bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief summary of your background and engineering focus"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Skills, Career Interests & Links
            </CardTitle>
            <CardDescription>
              Comma-separated tags and verified external profile URLs (http://
              or https://).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="skills">Skills (comma-separated)</Label>
              <Input
                id="skills"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="TypeScript, PostgreSQL, React"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="careerInterests">
                Career Interests (comma-separated)
              </Label>
              <Input
                id="careerInterests"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Backend Systems, Applied AI"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
              <Input
                id="linkedinUrl"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="githubUrl">GitHub URL</Label>
              <Input
                id="githubUrl"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/your-handle"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="portfolioUrl">Portfolio URL</Label>
              <Input
                id="portfolioUrl"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://your-portfolio.dev"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Saving...</span>
              </>
            ) : (
              "Save Personal Profile"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
