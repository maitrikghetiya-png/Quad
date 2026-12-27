"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, FileText, Loader2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import { formatCompensationInr } from "@/lib/student/opportunities-helpers";

export interface StudentOfferRow {
  id: string;
  companyName: string;
  roleTitle: string;
  offerType: "internship" | "ppo" | "final_placement" | "off_campus";
  offerStatus: string;
  outcomeVerificationStatus: string;
  isVerbalOnly: boolean;
  fixedCtcInr: number | null;
  variableCtcInr: number | null;
  issuedAt: string;
  decisionDeadline: string | null;
  declarationDeadline: string | null;
  joiningDate: string | null;
  joiningLocation: string | null;
  isUpgradeOffer: boolean;
}

export function OffersView({ initialOffers }: { initialOffers: StudentOfferRow[] }) {
  const router = useRouter();
  const [offers, setOffers] = useState<StudentOfferRow[]>(initialOffers);
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [issuedAt, setIssuedAt] = useState("");
  const [fixedCtc, setFixedCtc] = useState("");
  const [variableCtc, setVariableCtc] = useState("");
  const [isVerbalOnly, setIsVerbalOnly] = useState(false);
  const [joiningDate, setJoiningDate] = useState("");
  const [joiningLocation, setJoiningLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleDeclareOffCampus(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/student/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          roleTitle: roleTitle.trim(),
          issuedAt,
          fixedCtcInr: fixedCtc.trim() ? Number(fixedCtc.trim()) : null,
          variableCtcInr: variableCtc.trim() ? Number(variableCtc.trim()) : null,
          isVerbalOnly,
          joiningDate: joiningDate || null,
          joiningLocation: joiningLocation.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        offer?: {
          id: string;
          offer_type: StudentOfferRow["offerType"];
          declared_company_name: string;
          role_title: string;
          fixed_ctc_inr: number | null;
          variable_ctc_inr: number | null;
          is_verbal_only: boolean;
          outcome_verification_status: string;
          offer_status: string;
          issued_at: string;
          declaration_deadline: string | null;
        };
      };

      if (!res.ok || !data.offer) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to submit off-campus declaration.",
        });
        return;
      }

      setOffers((prev) => [
        {
          id: data.offer!.id,
          companyName: data.offer!.declared_company_name,
          roleTitle: data.offer!.role_title,
          offerType: data.offer!.offer_type,
          offerStatus: data.offer!.offer_status,
          outcomeVerificationStatus: data.offer!.outcome_verification_status,
          isVerbalOnly: data.offer!.is_verbal_only,
          fixedCtcInr: data.offer!.fixed_ctc_inr,
          variableCtcInr: data.offer!.variable_ctc_inr,
          issuedAt: data.offer!.issued_at,
          decisionDeadline: null,
          declarationDeadline: data.offer!.declaration_deadline,
          joiningDate: joiningDate || null,
          joiningLocation: joiningLocation.trim() || null,
          isUpgradeOffer: false,
        },
        ...prev,
      ]);

      setCompanyName("");
      setRoleTitle("");
      setIssuedAt("");
      setFixedCtc("");
      setVariableCtc("");
      setIsVerbalOnly(false);
      setJoiningDate("");
      setJoiningLocation("");
      setFeedback({
        type: "success",
        text: isVerbalOnly
          ? "Verbal offer noted as unconfirmed. Staff verification requires written documentation."
          : "Off-campus offer declared and queued for authorized staff verification.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while submitting declaration.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOfferDecision(
    offerId: string,
    decision: "accepted" | "declined"
  ) {
    setRespondingId(offerId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/student/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to record offer decision.",
        });
        return;
      }
      setOffers((prev) =>
        prev.map((o) =>
          o.id === offerId ? { ...o, offerStatus: decision } : o
        )
      );
      setFeedback({
        type: "success",
        text: `Offer ${decision}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating offer.",
      });
    } finally {
      setRespondingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Offers & Placements
        </h1>
        <p className="text-sm text-muted-foreground">
          Review internship, PPO, final placement, and off-campus offers.
          Fixed and variable compensation are displayed separately; verbal
          offers remain unconfirmed.
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Existing Offers List */}
      {offers.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No offers recorded yet</CardTitle>
            <CardDescription>
              Campus drive offers, PPOs, and verified off-campus declarations
              will appear here.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <Card key={offer.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="capitalize">
                      {offer.offerType.replace("_", " ")}
                    </Badge>
                    {offer.isVerbalOnly && (
                      <Badge variant="outline">Verbal (Unconfirmed)</Badge>
                    )}
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {offer.offerStatus}
                  </Badge>
                </div>
                <div>
                  <CardTitle className="text-base">{offer.roleTitle}</CardTitle>
                  <CardDescription>{offer.companyName}</CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <p>
                  Offer Date: {formatIstDateTime(offer.issuedAt)}
                </p>
                <p>
                  Fixed CTC:{" "}
                  <span className="font-medium text-foreground">
                    {formatCompensationInr(offer.fixedCtcInr)}
                  </span>
                </p>
                <p>
                  Variable Compensation:{" "}
                  <span className="font-medium text-foreground">
                    {formatCompensationInr(offer.variableCtcInr)}
                  </span>
                </p>
                <p>
                  Outcome Verification:{" "}
                  <span className="capitalize font-medium text-foreground">
                    {offer.outcomeVerificationStatus.replace("_", " ")}
                  </span>
                </p>
                {offer.decisionDeadline && (
                  <p>
                    Response Deadline: {formatIstDateTime(offer.decisionDeadline)}
                  </p>
                )}
                {offer.declarationDeadline && (
                  <p>
                    Declaration Deadline:{" "}
                    {formatIstDateTime(offer.declarationDeadline)}
                  </p>
                )}
                {(offer.joiningDate || offer.joiningLocation) && (
                  <p>
                    Joining: {offer.joiningDate ?? "TBD"}
                    {offer.joiningLocation ? ` • ${offer.joiningLocation}` : ""}
                  </p>
                )}
              </CardContent>

              {offer.offerStatus === "pending" && !offer.isVerbalOnly && (
                <CardFooter className="gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={respondingId === offer.id}
                    onClick={() => handleOfferDecision(offer.id, "accepted")}
                  >
                    Accept Offer
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={respondingId === offer.id}
                    onClick={() => handleOfferDecision(offer.id, "declined")}
                  >
                    Decline
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Off-Campus Offer Declaration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="size-4" aria-hidden="true" />
            <span>Declare Off-Campus Employment Offer</span>
          </CardTitle>
          <CardDescription>
            Official policy requires off-campus offers to be declared within 3
            working days. Verbal offers are recorded as unconfirmed until
            written proof is verified by staff.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleDeclareOffCampus}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="offCompany">Company Name</Label>
              <Input
                id="offCompany"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Employer name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offRole">Role Title</Label>
              <Input
                id="offRole"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Software Engineer"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offDate">Offer Date</Label>
              <Input
                id="offDate"
                type="date"
                required
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offFixed">Fixed CTC (INR, optional)</Label>
              <Input
                id="offFixed"
                type="number"
                min={0}
                value={fixedCtc}
                onChange={(e) => setFixedCtc(e.target.value)}
                placeholder="Annual fixed compensation"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offVar">
                Variable Compensation (INR, optional)
              </Label>
              <Input
                id="offVar"
                type="number"
                min={0}
                value={variableCtc}
                onChange={(e) => setVariableCtc(e.target.value)}
                placeholder="Separate variable / bonus"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offJoinLoc">Joining Location (optional)</Label>
              <Input
                id="offJoinLoc"
                value={joiningLocation}
                onChange={(e) => setJoiningLocation(e.target.value)}
                placeholder="City"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="offJoinDate">Joining Date (optional)</Label>
              <Input
                id="offJoinDate"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <Checkbox
                id="offVerbal"
                checked={isVerbalOnly}
                onCheckedChange={(checked) => setIsVerbalOnly(checked === true)}
              />
              <Label htmlFor="offVerbal" className="text-xs font-normal">
                This is a verbal offer only (marked unconfirmed)
              </Label>
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <FileText className="mr-1.5 size-4" />
                    <span>Submit Off-Campus Declaration</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
