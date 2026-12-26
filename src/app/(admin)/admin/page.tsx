import type { Metadata } from "next";
import { getUserAccessContext } from "@/lib/supabase";
import { PLATFORM_NAME } from "@/lib/constants";
import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Staff Administration",
  description: `Protected staff portal for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const access = await getUserAccessContext();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {PLATFORM_NAME} Staff Portal
          </h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {access?.user.email}
          </p>
        </div>
        <SignOutButton />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Staff Access Verified</CardTitle>
          <CardDescription>
            Roles: {access?.roles.join(", ") || "None"} | MFA Enrolled:{" "}
            {access?.mfa.hasVerifiedTotp ? "Yes" : "Pending"}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Campus-scoped staff administration modules will appear here.
        </CardContent>
      </Card>
    </main>
  );
}
