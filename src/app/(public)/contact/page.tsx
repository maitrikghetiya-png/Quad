import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { CAMPUS_LIST } from "@/config";
import { INSTITUTION_NAME, PLATFORM_NAME } from "@/lib/constants";
import { PageContainer } from "@/components/layout";
import { ContactForm } from "@/components/forms";
import { PageHeader } from "@/components/public";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${INSTITUTION_NAME} Partnerships and campus teams via ${PLATFORM_NAME}.`,
  alternates: { canonical: "/contact" },
};

const CONTACT_FAQS = [
  {
    q: "Which email is verified for Partnerships and policy queries?",
    a: "partnerships@quadcse.com is the official Partnerships Team email listed in the Quad AI v2.0 Placement Policy.",
  },
  {
    q: "How quickly are safety or student concerns acknowledged?",
    a: "Under Policy Section 4 and 16.2, safety concerns are acknowledged within 1 working day and other concerns receive a response within 3 working days.",
  },
  {
    q: "When will campus-specific phone numbers and street addresses appear?",
    a: "Campus street addresses, phone numbers, and named Campus Schedule contacts will be published once confirmed by institutional leadership.",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        badge="Support & Partnerships"
        title="Contact QUAD CSE"
        description={`Reach the ${INSTITUTION_NAME} Partnerships Team or view campus contact placeholders for Bengaluru, Patna, and Mangalore.`}
      />

      {/* General contact + Contact form */}
      <section aria-label="Contact details and form" className="border-b border-border py-12 sm:py-16">
        <PageContainer className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>General Contact Information</CardTitle>
                <CardDescription>
                  Partnerships & Student Opportunities Desk
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
                  <a
                    href="mailto:partnerships@quadcse.com"
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    partnerships@quadcse.com
                  </a>
                  <Badge variant="secondary">Verified</Badge>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-4" aria-hidden="true" />
                  <span>Phone: Institutional confirmation required</span>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Campus Contact Cards</h2>
              {CAMPUS_LIST.map((campus) => (
                <Card key={campus.code} size="sm">
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <span>{campus.name}</span>
                    </CardTitle>
                    <Badge variant={campus.enabledForPilot ? "default" : "outline"}>
                      {campus.enabledForPilot ? "Pilot" : "Planned"}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-1 text-xs text-muted-foreground">
                    <p>Address: Institutional confirmation required</p>
                    <p>Campus Desk Email / Phone: Pending Campus Schedule</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <ContactForm />
        </PageContainer>
      </section>

      {/* FAQ */}
      <section aria-labelledby="contact-faq" className="py-12 sm:py-16">
        <PageContainer className="space-y-6">
          <h2 id="contact-faq">Frequently asked questions</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {CONTACT_FAQS.map((faq) => (
              <Card key={faq.q}>
                <CardHeader>
                  <CardTitle className="text-base">{faq.q}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </PageContainer>
      </section>
    </>
  );
}
