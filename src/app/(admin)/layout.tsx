import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getUserAccessContext } from "@/lib/supabase";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const access = await getUserAccessContext();
  if (!access) {
    redirect("/login?error=auth_required");
  }
  if (!access.isEmailVerified) {
    redirect("/login?error=email_unverified");
  }
  if (!access.isPrivilegedStaff) {
    redirect("/login?error=forbidden");
  }

  return (
    <div className="min-h-screen flex flex-col">
      {!access.mfa.hasVerifiedTotp && (
        <div
          role="status"
          className="border-b border-border bg-muted/60 px-4 py-2 text-center text-xs text-foreground"
        >
          Security Notice: TOTP Multi-Factor Authentication (MFA) is required
          for privileged staff accounts. Please enroll MFA in your account
          security settings.
        </div>
      )}
      {children}
    </div>
  );
}
