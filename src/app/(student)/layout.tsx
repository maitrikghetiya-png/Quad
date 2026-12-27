import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  createServerSupabaseClient,
  getCurrentUser,
  isEmailVerified,
} from "@/lib/supabase";
import { StudentPortalShell } from "@/components/student/student-portal-shell";

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?error=auth_required");
  }
  if (!isEmailVerified(user)) {
    redirect("/login?error=email_unverified");
  }

  const supabase = await createServerSupabaseClient();
  const [{ data: registry }, { count: unreadCount }] = await Promise.all([
    supabase
      .from("student_registry")
      .select("full_name, campuses(name)")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_user_id", user.id)
      .is("read_at", null),
  ]);

  const regRow = registry as {
    full_name?: string;
    campuses?: { name?: string } | { name?: string }[] | null;
  } | null;

  const campusObj = Array.isArray(regRow?.campuses)
    ? regRow?.campuses[0]
    : regRow?.campuses;

  const campusLabel = campusObj?.name ?? "Campus Pending";
  const displayName =
    regRow?.full_name ??
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "Student");
  const initials = deriveInitials(displayName);

  return (
    <StudentPortalShell
      campusLabel={campusLabel}
      displayName={displayName}
      initials={initials}
      unreadNotifications={unreadCount ?? 0}
    >
      {children}
    </StudentPortalShell>
  );
}
