"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function AttendanceDisputeDialog({
  attendanceRecordId,
  eventTitle,
  disabled,
}: {
  attendanceRecordId: string;
  eventTitle: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reasonCategory, setReasonCategory] = useState("technical_checkin_issue");
  const [explanation, setExplanation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/attendance-disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendanceRecordId,
          reasonCategory,
          explanation: explanation.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit attendance dispute.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: "Dispute submitted for authorized staff review.",
      });
      setExplanation("");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting dispute.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" variant="outline" size="sm" disabled={disabled}>
            {disabled ? "Dispute Open" : "Dispute"}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit Attendance Dispute</DialogTitle>
          <DialogDescription>
            Session: {eventTitle}. Pending disputes do not automatically apply
            Trust Score deductions.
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
            <Label htmlFor="disputeCategory">Reason Category</Label>
            <Select
              value={reasonCategory}
              onValueChange={(v) => v && setReasonCategory(v)}
            >
              <SelectTrigger id="disputeCategory">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technical_checkin_issue">
                  Technical Check-In Issue
                </SelectItem>
                <SelectItem value="approved_academic_conflict">
                  Approved Academic Conflict
                </SelectItem>
                <SelectItem value="official_duty">Official Duty</SelectItem>
                <SelectItem value="medical">Medical (No Diagnosis)</SelectItem>
                <SelectItem value="grace_pass_request">
                  Grace Pass Request
                </SelectItem>
                <SelectItem value="other_valid_reason">
                  Other Valid Reason
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="disputeExplanation">Explanation</Label>
            <Textarea
              id="disputeExplanation"
              required
              minLength={10}
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Describe the attendance discrepancy (minimum 10 characters; do not include medical diagnoses)"
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                "Submit Dispute"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
