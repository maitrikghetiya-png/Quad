import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password",
  description: `Set a new password for your ${PLATFORM_NAME} account.`,
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
