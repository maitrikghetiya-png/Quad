import { Suspense } from "react";
import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import { getStudentDashboardData } from "@/lib/student/dashboard";
import { StudentDashboardView } from "@/components/student/dashboard-view";
import { PortalLoadingSkeleton } from "@/components/student/student-portal-states";

export const metadata: Metadata = {
  title: "Student Dashboard",
  description: `Authenticated student portal overview for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

async function DashboardContent() {
  const data = await getStudentDashboardData();
  return <StudentDashboardView data={data} />;
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<PortalLoadingSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
