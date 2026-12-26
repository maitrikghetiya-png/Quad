import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase";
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
  title: "Student Dashboard",
  description: `Authenticated portal for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {PLATFORM_NAME} Portal
          </h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {user?.email ?? "Authenticated user"}
          </p>
        </div>
        <SignOutButton />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Session Verified</CardTitle>
          <CardDescription>
            Your email-verified Supabase session is active via secure HTTP
            cookies.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Student portal modules will connect here as Phase 5–6 data services
          are enabled.
        </CardContent>
      </Card>
    </main>
  );
}
