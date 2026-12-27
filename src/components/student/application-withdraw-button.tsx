"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ApplicationWithdrawButton({
  applicationId,
  canWithdraw,
}: {
  applicationId: string;
  canWithdraw: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canWithdraw) return null;

  async function handleWithdraw() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/student/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "withdraw" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to withdraw application.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while withdrawing application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={submitting}
        onClick={handleWithdraw}
      >
        {submitting ? (
          <>
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            <span>Withdrawing...</span>
          </>
        ) : (
          "Withdraw Application"
        )}
      </Button>
    </div>
  );
}
