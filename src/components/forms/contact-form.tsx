"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import {
  contactFormSchema,
  type ContactFormValues,
} from "@/lib/validations/contact";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

/**
 * Client-validated Contact Form with demo-only confirmation (no backend connected).
 */
export function ContactForm({
  selectedCampus,
}: {
  selectedCampus?: "bengaluru" | "patna" | "mangalore";
}) {
  const [validatedSubmission, setValidatedSubmission] =
    useState<ContactFormValues | null>(null);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      campus: selectedCampus ?? "bengaluru",
      subject: "",
      message: "",
    },
  });

  function onSubmit(values: ContactFormValues) {
    setValidatedSubmission(values);
  }

  const hasErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle>Send a Message</CardTitle>
        <CardDescription>
          Validate your inquiry details for campus or partnerships support.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {validatedSubmission && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-foreground"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-medium text-foreground">
                Demo confirmation — message validated locally
              </p>
              <p className="text-muted-foreground">
                Backend contact delivery is not connected yet. For urgent
                queries, email{" "}
                <a
                  href="mailto:partnerships@quadcse.com"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  partnerships@quadcse.com
                </a>
                .
              </p>
            </div>
          </div>
        )}

        {hasErrors && !validatedSubmission && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Please fix the highlighted fields before continuing.</span>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        placeholder="+91 98XXXXXXXX"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="campus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Campus</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        if (value) field.onChange(value);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select campus" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CAMPUS_LIST.map((campus) => (
                          <SelectItem key={campus.code} value={campus.code}>
                            {campus.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="How can we help?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Write your question or inquiry..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit">Validate Message</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset();
                  setValidatedSubmission(null);
                }}
              >
                Reset
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
