import { z } from "zod";

export const LEAD_CONSENT_TEXT =
  "I agree that Incepto Scholars may contact me about my enquiry";

export const LEAD_PHD_JOURNEY_OPTIONS = [
  "Still exploring if PHD is right for me",
  "Actively planning to apply within a year",
  "Already applying",
  "Shortlisting",
] as const;

export const LEAD_RESEARCH_ENERGIZER_OPTIONS = [
  "Building new theories",
  "Solving real-world problems",
  "Finding patterns in data",
  "Telling stories through real cases",
] as const;

export const LEAD_DOCTORAL_PULL_OPTIONS = [
  "Academic career",
  "Becoming faculty/professor in future",
  "Deepen expertise in my current field",
  "A long-standing personal goal",
  "Still figuring that out",
] as const;

export const LEAD_FIELD_OF_INTEREST_OPTIONS = [
  "Management / Business",
  "Social Science",
  "Humanities",
  "STEM",
  "Other",
] as const;

export const LEAD_PRIOR_ACTIONS_OPTIONS = [
  "Drafted a research idea or proposal outline",
  "Reached out to a potential supervisor",
  "Started reading in my area of interest",
  "Requested a recommendation letter",
  "None yet, just starting to explore",
] as const;

export const LEAD_PLAN_PROBLEM_OPTIONS = [
  "I'd want to understand exactly where my assumption went wrong before deciding what's next",
  "I'd rework my approach around the new information and keep going",
  "I'd feel thrown off and want to talk it through with someone before moving forward",
  "I'd look for a simpler alternative that avoids the problem altogether",
] as const;

export const LEAD_CONSISTENT_EFFORT_OPTIONS = [
  "I stayed focused on the end result, I don't need to enjoy every step",
  "I broke it into smaller pieces so I always had something to complete",
  "I leaned on people around me for encouragement",
  "Honestly, I usually lose steam unless something forces me to continue",
] as const;

export const LEAD_ACADEMIC_PERFORMANCE_OPTIONS = [
  "Consistently strong across both",
  "Improved significantly from 10th to 12th",
  "Average, but steady",
  "Started strong, dipped later",
] as const;

export const LEAD_PROFESSIONAL_SITUATION_OPTIONS = [
  "Student, not yet working",
  "Early career (0-3 yrs)",
  "Mid-career professional (4-10 yrs)",
  "Senior professional / leadership role (10+ yrs)",
  "Career break / not currently working",
] as const;

export const LEAD_FUNDING_OPTIONS = [
  "Self-funded",
  "Looking for a scholarship or funded position",
  "Employer-sponsored",
  "Haven't figured this out yet",
] as const;

export const LEAD_START_TIMELINE_OPTIONS = [
  "Within 6 months",
  "6-12 months",
  "1-2 years",
  "Just exploring, no timeline yet",
] as const;

export const LEAD_MENTORING_FIT_OPTIONS = [
  "Yes, exactly what I want",
  "Not sure, I'd like to discuss this",
  "I'd want more hands-on drafting support than this",
] as const;

export const LEAD_DISCOVERY_CALL_OPTIONS = [
  "Yes, Definitely",
  "Not now",
  "Maybe Later",
  "Just exploring",
] as const;

export const LEAD_REFERRAL_SOURCE_OPTIONS = [
  "Instagram",
  "Linkedin",
  "From a friend",
  "Facebook",
  "Other",
] as const;

export const LEAD_QUESTIONS = {
  phdJourney: "Where are you in your PHD journey right now ?",
  researchEnergizer: "What kind of research energizes you most?",
  doctoralPull: "What's pulling you toward doctoral study right now?",
  fieldOfInterest: "Which field is your interest in?",
  priorActions:
    "Have you already done any of these on your own? (tick all that apply)",
  planProblemReaction:
    "Your original plan hits a real problem: something you assumed was true turns out to be wrong, and it changes everything about your approach. What's closest to how you'd react?",
  consistentEffortDriver:
    "Think of the last time you worked toward something for weeks or months of consistent effort. What kept you going when it got tedious or slow?",
  academicPerformance:
    "How would you describe your academic performance through school (10th/12th)?",
  professionalSituation: "What's your current professional situation?",
  fundingPlan: "How are you thinking of funding your PhD?",
  startTimeline: "How soon are you hoping to start?",
  mentoringFit:
    "Incepto Scholar's mentors guide, review, and give expert feedback at every phase, but the research, writing, and submission work is yours, with our structure and support. Does this match what you're looking for?",
  discoveryCallInterest:
    "Do you want to book a free discovery call as 1-1 session?",
  referralSource: "How did you hear about Incepto Scholars?",
} as const;

export function normalizeIndianPhone(input: string): string {
  const cleaned = input.trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+91") && cleaned.length === 13) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return cleaned.slice(2);
  }
  if (cleaned.startsWith("0") && cleaned.length === 11) {
    return cleaned.slice(1);
  }
  return cleaned;
}

export function formatPriorActionsForSheet(
  actions: readonly string[] | null | undefined,
): string {
  if (!actions || actions.length === 0) {
    return "";
  }
  const selected = new Set(actions);
  return LEAD_PRIOR_ACTIONS_OPTIONS.filter((opt) => selected.has(opt)).join(
    ", ",
  );
}

export function formatFieldOfInterestForSheet(
  field: string | null | undefined,
  other: string | null | undefined,
): string {
  if (field === "Other") {
    const trimmed = other?.trim();
    return trimmed ? trimmed : "Other";
  }
  return field ?? "";
}

export const LeadPhoneSchema = z
  .string()
  .transform(normalizeIndianPhone)
  .pipe(
    z
      .string()
      .regex(
        /^\d{10}$/,
        "Please enter a valid 10-digit phone or WhatsApp number.",
      ),
  );

export const LeadEmailVerifiedViaSchema = z.enum(["google", "otp"]);
export type LeadEmailVerifiedVia = z.infer<typeof LeadEmailVerifiedViaSchema>;

export const LeadSheetSyncStatusSchema = z.enum([
  "pending",
  "synced",
  "failed",
  "skipped",
]);
export type LeadSheetSyncStatus = z.infer<typeof LeadSheetSyncStatusSchema>;

export const LeadPhdJourneySchema = z.enum(LEAD_PHD_JOURNEY_OPTIONS);
export const LeadResearchEnergizerSchema = z.enum(
  LEAD_RESEARCH_ENERGIZER_OPTIONS,
);
export const LeadDoctoralPullSchema = z.enum(LEAD_DOCTORAL_PULL_OPTIONS);
export const LeadFieldOfInterestSchema = z.enum(LEAD_FIELD_OF_INTEREST_OPTIONS);
export const LeadPriorActionSchema = z.enum(LEAD_PRIOR_ACTIONS_OPTIONS);
export const LeadPlanProblemSchema = z.enum(LEAD_PLAN_PROBLEM_OPTIONS);
export const LeadConsistentEffortSchema = z.enum(
  LEAD_CONSISTENT_EFFORT_OPTIONS,
);
export const LeadAcademicPerformanceSchema = z.enum(
  LEAD_ACADEMIC_PERFORMANCE_OPTIONS,
);
export const LeadProfessionalSituationSchema = z.enum(
  LEAD_PROFESSIONAL_SITUATION_OPTIONS,
);
export const LeadFundingSchema = z.enum(LEAD_FUNDING_OPTIONS);
export const LeadStartTimelineSchema = z.enum(LEAD_START_TIMELINE_OPTIONS);
export const LeadMentoringFitSchema = z.enum(LEAD_MENTORING_FIT_OPTIONS);
export const LeadDiscoveryCallSchema = z.enum(LEAD_DISCOVERY_CALL_OPTIONS);
export const LeadReferralSourceSchema = z.enum(LEAD_REFERRAL_SOURCE_OPTIONS);

export const RequestLeadOtpRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  turnstileToken: z.string().default(""),
  websiteHoneypot: z.string().max(0).optional(),
});
export type RequestLeadOtpRequest = z.infer<typeof RequestLeadOtpRequestSchema>;

export const RequestLeadOtpResponseSchema = z.object({
  sent: z.literal(true),
  expiresInSeconds: z.number().int().positive(),
  deliveryMode: z.enum(["resend", "dev_console"]),
});
export type RequestLeadOtpResponse = z.infer<
  typeof RequestLeadOtpResponseSchema
>;

export const VerifyLeadOtpRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit verification code."),
});
export type VerifyLeadOtpRequest = z.infer<typeof VerifyLeadOtpRequestSchema>;

export const VerifyLeadGoogleRequestSchema = z.object({
  idToken: z.string().min(1).max(8192),
  turnstileToken: z.string().default(""),
  websiteHoneypot: z.string().max(0).optional(),
});
export type VerifyLeadGoogleRequest = z.infer<
  typeof VerifyLeadGoogleRequestSchema
>;

export const VerifyLeadEmailResponseSchema = z.object({
  verified: z.literal(true),
  email: z.string().email(),
  verifiedVia: LeadEmailVerifiedViaSchema,
  prefill: z.object({
    fullName: z.string().nullable(),
    phone: z.string().nullable(),
  }),
  verificationToken: z.string().min(1),
});
export type VerifyLeadEmailResponse = z.infer<
  typeof VerifyLeadEmailResponseSchema
>;

export const SubmitLeadPart1RequestSchema = z
  .object({
    verificationToken: z.string().min(1),
    fullName: z.string().trim().min(2, "Please enter your full name.").max(160),
    phone: LeadPhoneSchema,
    phdJourney: LeadPhdJourneySchema.nullable().optional(),
    researchEnergizer: LeadResearchEnergizerSchema.nullable().optional(),
    doctoralPull: LeadDoctoralPullSchema.nullable().optional(),
    fieldOfInterest: LeadFieldOfInterestSchema.nullable().optional(),
    fieldOfInterestOther: z.string().trim().max(160).nullable().optional(),
    consentAccepted: z.literal(true, {
      error: "Please agree to be contacted about your enquiry.",
    }),
    websiteHoneypot: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fieldOfInterest === "Other") {
      const other = data.fieldOfInterestOther?.trim() ?? "";
      if (other.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["fieldOfInterestOther"],
          message: "Please specify your field of interest.",
        });
      }
    }
  });
export type SubmitLeadPart1Request = z.infer<
  typeof SubmitLeadPart1RequestSchema
>;

export const SubmitLeadPart1ResponseSchema = z.object({
  inquiryId: z.string().uuid(),
  leadToken: z.string().min(1),
  submittedAt: z.string(),
  part2Completed: z.boolean(),
});
export type SubmitLeadPart1Response = z.infer<
  typeof SubmitLeadPart1ResponseSchema
>;

export const SubmitLeadPart2RequestSchema = z.object({
  leadToken: z.string().min(1),
  priorActions: z.array(LeadPriorActionSchema).default([]),
  planProblemReaction: LeadPlanProblemSchema.nullable().optional(),
  consistentEffortDriver: LeadConsistentEffortSchema.nullable().optional(),
  academicPerformance: LeadAcademicPerformanceSchema.nullable().optional(),
  professionalSituation: LeadProfessionalSituationSchema.nullable().optional(),
  fundingPlan: LeadFundingSchema.nullable().optional(),
  startTimeline: LeadStartTimelineSchema.nullable().optional(),
  mentoringFit: LeadMentoringFitSchema.nullable().optional(),
  discoveryCallInterest: LeadDiscoveryCallSchema,
  referralSource: LeadReferralSourceSchema,
});
export type SubmitLeadPart2Request = z.infer<
  typeof SubmitLeadPart2RequestSchema
>;

export const SubmitLeadPart2ResponseSchema = z.object({
  inquiryId: z.string().uuid(),
  part2Completed: z.literal(true),
  updatedAt: z.string(),
});
export type SubmitLeadPart2Response = z.infer<
  typeof SubmitLeadPart2ResponseSchema
>;
