import { Suspense } from "react";
import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import { LoginForm } from "@/components/forms";

export const metadata: Metadata = {
  title: "Login",
  description: `Sign in to your ${PLATFORM_NAME} student or staff account.`,
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
