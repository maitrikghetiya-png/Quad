"use client";

import { PortalErrorState } from "@/components/student/student-portal-states";

export default function StudentPortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <PortalErrorState onRetry={reset} />;
}
