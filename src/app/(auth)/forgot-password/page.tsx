import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import { ForgotPasswordForm } from "@/components/forms/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: `Password recovery for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
