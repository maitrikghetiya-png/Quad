import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, ShieldCheck } from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import { getMfaStatus, requireAuthenticatedUser } from "@/lib/supabase";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Account Settings",
  description: `Account security and session settings for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentSettingsPage() {
  const [user, mfa] = await Promise.all([
    requireAuthenticatedUser(),
    getMfaStatus(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your authentication security and active session.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span>Authentication & Session</span>
          </CardTitle>
          <CardDescription>
            Secured via cookie-based Supabase Auth SSR sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">Registered Email</p>
              <p className="font-medium">{user.email}</p>
            </div>
            <Badge variant="default">Email Verified</Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">
                Multi-Factor Authentication (TOTP)
              </p>
              <p className="font-medium">
                {mfa.hasVerifiedTotp ? "Enrolled" : "Not enrolled"}
              </p>
            </div>
            <Badge variant="outline">
              Level: {mfa.currentLevel ?? "aal1"}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/forgot-password" />}
            >
              <KeyRound className="mr-1.5 size-4" aria-hidden="true" />
              Reset Password
            </Button>
            <SignOutButton />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
