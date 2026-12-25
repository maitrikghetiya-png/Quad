import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import { RegisterForm } from "@/components/forms";

export const metadata: Metadata = {
  title: "Register",
  description: `Student pre-registration interface for ${PLATFORM_NAME}.`,
  alternates: { canonical: "/register" },
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return <RegisterForm />;
}
