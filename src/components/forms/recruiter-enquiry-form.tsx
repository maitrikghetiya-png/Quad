"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  recruiterEnquirySchema,
  type RecruiterEnquiryValues,
} from "@/lib/validations/recruiter-enquiry";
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
  FormDescription,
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

const REQUIREMENT_LABELS: Record<
  RecruiterEnquiryValues["hiringRequirement"],
  string
> = {
  internships: "Internships",
  full_time: "Full-Time Placements",
  both: "Internships & Full-Time Placements",
  campus_event: "QuadX Session / Hackathon / Campus Event",
};

/**
 * Frontend-validated Recruiter Enquiry Form (prepared for future backend integration).
 */
export function RecruiterEnquiryForm() {
  const [validatedPayload, setValidatedPayload] =
    useState<RecruiterEnquiryValues | null>(null);

  const form = useForm<RecruiterEnquiryValues>({
    resolver: zodResolver(recruiterEnquirySchema),
    defaultValues: {
      companyName: "",
      recruiterName: "",
      officialEmail: "",
      phone: "",
      hiringRequirement: "internships",
      message: "",
    },
  });

  function onSubmit(values: RecruiterEnquiryValues) {
    setValidatedPayload(values);
  }

  const hasErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle>Recruiter Enquiry Form</CardTitle>
        <CardDescription>
          Share your hiring requirements with the Quad AI Partnerships Team.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {validatedPayload && (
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
                Enquiry details validated (preview mode)
              </p>
              <p className="text-muted-foreground">
                Thank you, {validatedPayload.recruiterName} (
                {validatedPayload.companyName}). Backend form submission is not
                yet connected in Phase 3; please also email{" "}
                <a
                  href="mailto:partnerships@quadcse.com"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  partnerships@quadcse.com
                </a>{" "}
                for immediate coordination.
              </p>
            </div>
          </div>
        )}

        {hasErrors && !validatedPayload && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Please review and correct the highlighted fields below.</span>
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
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recruiterName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recruiter name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="officialEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Official email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="name@company.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
            </div>

            <FormField
              control={form.control}
              name="hiringRequirement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hiring requirement</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) field.onChange(value);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select hiring requirement" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(REQUIREMENT_LABELS).map(
                        ([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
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
                      placeholder="Share role details, target campuses, timelines, or questions..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Include preferred campus(es): Bengaluru, Patna, Mangalore,
                    or Remote.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit">Validate & Preview Enquiry</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset();
                  setValidatedPayload(null);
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
