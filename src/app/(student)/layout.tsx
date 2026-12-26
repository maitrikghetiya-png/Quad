import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, isEmailVerified } from "@/lib/supabase";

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

  return <div className="min-h-screen flex flex-col">{children}</div>;
}
