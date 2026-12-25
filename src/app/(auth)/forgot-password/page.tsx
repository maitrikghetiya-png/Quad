import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: `Password recovery information for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <Card variant="elevated" className="w-full max-w-md">
      <CardHeader className="space-y-2">
        <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
          <KeyRound className="size-4" aria-hidden="true" />
        </div>
        <CardTitle>Password Recovery</CardTitle>
        <CardDescription>
          Self-service password reset will be enabled with Supabase Auth in
          Phase 5.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        For urgent account assistance, contact your campus Student Success or
        Partnerships desk.
      </CardContent>
      <CardFooter>
        <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Back to Login
        </Button>
      </CardFooter>
    </Card>
  );
}
