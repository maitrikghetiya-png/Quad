import {
  DECLARATION_DEADLINE_WORKING_DAYS,
  PLACEMENT_UPGRADE_CTC_MULTIPLIER,
} from "../constants.ts";

/**
 * Authoritative policy check for offer upgrade eligibility (Quad Placement Policy v2.0).
 * Compares ONLY fixed CTC (never variable compensation) against PLACEMENT_UPGRADE_CTC_MULTIPLIER (1.5x).
 */
export function evaluateOfferUpgradeEligibility(
  existingAcceptedFixedCtcInr: number | null,
  newOfferFixedCtcInr: number | null
): { eligible: boolean; reason: string } {
  if (existingAcceptedFixedCtcInr === null || existingAcceptedFixedCtcInr <= 0) {
    return {
      eligible: true,
      reason: "No prior accepted fixed-CTC placement on record.",
    };
  }
  if (newOfferFixedCtcInr === null || newOfferFixedCtcInr <= 0) {
    return {
      eligible: false,
      reason:
        "Fixed CTC must be officially provided to evaluate upgrade eligibility.",
    };
  }

  const requiredFixedCtc =
    existingAcceptedFixedCtcInr * PLACEMENT_UPGRADE_CTC_MULTIPLIER;

  if (newOfferFixedCtcInr >= requiredFixedCtc) {
    return {
      eligible: true,
      reason: `Meets ${PLACEMENT_UPGRADE_CTC_MULTIPLIER}x fixed-CTC upgrade threshold (≥ ₹${Math.round(requiredFixedCtc).toLocaleString("en-IN")}).`,
    };
  }

  return {
    eligible: false,
    reason: `Upgrade requires at least ${PLACEMENT_UPGRADE_CTC_MULTIPLIER}x existing fixed CTC (≥ ₹${Math.round(requiredFixedCtc).toLocaleString("en-IN")}). Variable pay is excluded.`,
  };
}

/**
 * Computes the off-campus declaration deadline (3 working days from issued_at, skipping Sat/Sun).
 */
export function computeDeclarationDeadline(issuedAtIso: string): string {
  const date = new Date(issuedAtIso);
  let remaining = DECLARATION_DEADLINE_WORKING_DAYS;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.getUTCDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return date.toISOString();
}
