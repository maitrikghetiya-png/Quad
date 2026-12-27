"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OpportunityApplyButton({
  driveId,
  canApply,
  alreadyApplied,
}: {
  driveId: string;
  canApply: boolean;
  alreadyApplied: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [applied, setApplied] = useState(alreadyApplied);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleApply() {
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveId }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit application.",
        });
        return;
      }

      setApplied(true);
      setFeedback({
        type: "success",
        text: "Application submitted successfully.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting application.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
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

      <Button
        type="button"
        disabled={!canApply || applied || submitting}
        onClick={handleApply}
        className="w-full sm:w-auto"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            <span>Submitting...</span>
          </>
        ) : applied ? (
          "Application Submitted"
        ) : canApply ? (
          "Submit Application"
        ) : (
          "Not Eligible to Apply"
        )}
      </Button>
    </div>
  );
}
