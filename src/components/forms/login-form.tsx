"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { loginSchema, type LoginFormValues } from "@/lib/validations/auth";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const QUERY_ERROR_MESSAGES: Record<string, string> = {
  auth_required: "Please sign in to access that portal route.",
  email_unverified:
    "Your email address must be verified before accessing student or portal records.",
  forbidden: "You do not have permission to access that administrative route.",
  auth_callback_failed:
    "Your verification or reset link has expired or is invalid. Please try again.",
};

/**
 * QUAD CSE Login frontend connected to Supabase Auth via server-side SSR route.
 * Never stores passwords or tokens in browser storage.
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const queryError = searchParams.get("error");
  const initialNotice = queryError
    ? QUERY_ERROR_MESSAGES[queryError] ?? null
    : null;
  const [authNotice, setAuthNotice] = useState<string | null>(initialNotice);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setIsSubmitting(true);
    setAuthNotice(null);

    // Clear password from form state immediately; no local/session storage used.
    form.setValue("password", "");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setAuthNotice(
          data.error ?? "Unable to sign in. Please check your credentials."
        );
        return;
      }

      const redirectParam = searchParams.get("redirectTo");
      const safeRedirect =
        redirectParam &&
        redirectParam.startsWith("/") &&
        !redirectParam.startsWith("//")
          ? redirectParam
          : data.redirectTo ?? "/dashboard";

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setAuthNotice("Network error while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card variant="elevated" className="w-full max-w-md">
      <CardHeader className="space-y-2">
        <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
          <Lock className="size-4" aria-hidden="true" />
        </div>
        <CardTitle>Sign in to {PLATFORM_NAME}</CardTitle>
        <CardDescription>
          Access your student, placement, or institutional portal.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {authNotice && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{authNotice}</span>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="you@quadcse.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Password</FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        className="pr-9"
                        {...field}
                      />
                    </FormControl>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Checking...</span>
                </>
              ) : (
                "Login"
              )}
            </Button>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>New student at Quad AI?</span>
        <Link
          href="/register"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Register
        </Link>
      </CardFooter>
    </Card>
  );
}
