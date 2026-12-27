"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AcademicCorrectionDialog() {
  const [open, setOpen] = useState(false);
  const [academicYear, setAcademicYear] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const requestedChanges: Record<string, unknown> = {};
    if (rollNumber.trim()) {
      requestedChanges.rollNumber = rollNumber.trim();
    }
    if (academicYear.trim()) {
      const parsedYear = Number(academicYear.trim());
      if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 6) {
        setFeedback({
          type: "error",
          text: "Academic year must be an integer between 1 and 6.",
        });
        setSubmitting(false);
        return;
      }
      requestedChanges.academicYear = parsedYear;
    }

    if (Object.keys(requestedChanges).length === 0) {
      setFeedback({
        type: "error",
        text: "Specify at least one field to correct (e.g., Student ID or Academic Year).",
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/profile/change-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetProfileType: "student",
          requestedChanges,
          reason: reason.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit correction request.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Correction request submitted for authorized staff review.",
      });
      setRollNumber("");
      setAcademicYear("");
      setReason("");
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting request.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" variant="outline" size="sm">
            Request Institutional Correction
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Academic Record Correction</DialogTitle>
          <DialogDescription>
            Institutional records are read-only. Submitted corrections require
            authorized staff verification and approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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

          <div className="space-y-1.5">
            <Label htmlFor="corrRollNumber">Corrected Student ID (optional)</Label>
            <Input
              id="corrRollNumber"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Leave blank if unchanged"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="corrAcademicYear">
              Corrected Academic Year (1–6, optional)
            </Label>
            <Input
              id="corrAcademicYear"
              type="number"
              min={1}
              max={6}
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Leave blank if unchanged"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="corrReason">Reason for Correction</Label>
            <Textarea
              id="corrReason"
              required
              minLength={10}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the discrepancy (minimum 10 characters)"
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                "Submit Request"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
