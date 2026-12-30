import { describe, expect, it } from "vitest";
import {
  formatFieldOfInterestForSheet,
  formatPriorActionsForSheet,
  LEAD_ACADEMIC_PERFORMANCE_OPTIONS,
  LEAD_CONSENT_TEXT,
  LEAD_CONSISTENT_EFFORT_OPTIONS,
  LEAD_DISCOVERY_CALL_OPTIONS,
  LEAD_DOCTORAL_PULL_OPTIONS,
  LEAD_FIELD_OF_INTEREST_OPTIONS,
  LEAD_FUNDING_OPTIONS,
  LEAD_MENTORING_FIT_OPTIONS,
  LEAD_PHD_JOURNEY_OPTIONS,
  LEAD_PLAN_PROBLEM_OPTIONS,
  LEAD_PRIOR_ACTIONS_OPTIONS,
  LEAD_PROFESSIONAL_SITUATION_OPTIONS,
  LEAD_REFERRAL_SOURCE_OPTIONS,
  LEAD_RESEARCH_ENERGIZER_OPTIONS,
  LEAD_START_TIMELINE_OPTIONS,
  normalizeIndianPhone,
  RequestLeadOtpRequestSchema,
  SubmitLeadPart1RequestSchema,
  SubmitLeadPart2RequestSchema,
} from "./leads.js";

describe("lead questionnaire contracts", () => {
  it("preserves exact verbatim option strings required for Google Sheet scoring", () => {
    expect(LEAD_CONSENT_TEXT).toBe(
      "I agree that Incepto Scholars may contact me about my enquiry",
    );
    expect(LEAD_PHD_JOURNEY_OPTIONS).toEqual([
      "Still exploring if PHD is right for me",
      "Actively planning to apply within a year",
      "Already applying",
      "Shortlisting",
    ]);
    expect(LEAD_RESEARCH_ENERGIZER_OPTIONS).toEqual([
      "Building new theories",
      "Solving real-world problems",
      "Finding patterns in data",
      "Telling stories through real cases",
    ]);
    expect(LEAD_DOCTORAL_PULL_OPTIONS).toEqual([
      "Academic career",
      "Becoming faculty/professor in future",
      "Deepen expertise in my current field",
      "A long-standing personal goal",
      "Still figuring that out",
    ]);
    expect(LEAD_FIELD_OF_INTEREST_OPTIONS).toEqual([
      "Management / Business",
      "Social Science",
      "Humanities",
      "STEM",
      "Other",
    ]);
    expect(LEAD_PRIOR_ACTIONS_OPTIONS).toEqual([
      "Drafted a research idea or proposal outline",
      "Reached out to a potential supervisor",
      "Started reading in my area of interest",
      "Requested a recommendation letter",
      "None yet, just starting to explore",
    ]);
    expect(LEAD_PLAN_PROBLEM_OPTIONS).toEqual([
      "I'd want to understand exactly where my assumption went wrong before deciding what's next",
      "I'd rework my approach around the new information and keep going",
      "I'd feel thrown off and want to talk it through with someone before moving forward",
      "I'd look for a simpler alternative that avoids the problem altogether",
    ]);
    expect(LEAD_CONSISTENT_EFFORT_OPTIONS).toEqual([
      "I stayed focused on the end result, I don't need to enjoy every step",
      "I broke it into smaller pieces so I always had something to complete",
      "I leaned on people around me for encouragement",
      "Honestly, I usually lose steam unless something forces me to continue",
    ]);
    expect(LEAD_ACADEMIC_PERFORMANCE_OPTIONS).toEqual([
      "Consistently strong across both",
      "Improved significantly from 10th to 12th",
      "Average, but steady",
      "Started strong, dipped later",
    ]);
    expect(LEAD_PROFESSIONAL_SITUATION_OPTIONS).toEqual([
      "Student, not yet working",
      "Early career (0-3 yrs)",
      "Mid-career professional (4-10 yrs)",
      "Senior professional / leadership role (10+ yrs)",
      "Career break / not currently working",
    ]);
    expect(LEAD_FUNDING_OPTIONS).toEqual([
      "Self-funded",
      "Looking for a scholarship or funded position",
      "Employer-sponsored",
      "Haven't figured this out yet",
    ]);
    expect(LEAD_START_TIMELINE_OPTIONS).toEqual([
      "Within 6 months",
      "6-12 months",
      "1-2 years",
      "Just exploring, no timeline yet",
    ]);
    expect(LEAD_MENTORING_FIT_OPTIONS).toEqual([
      "Yes, exactly what I want",
      "Not sure, I'd like to discuss this",
      "I'd want more hands-on drafting support than this",
    ]);
    expect(LEAD_DISCOVERY_CALL_OPTIONS).toEqual([
      "Yes, Definitely",
      "Not now",
      "Maybe Later",
      "Just exploring",
    ]);
    expect(LEAD_REFERRAL_SOURCE_OPTIONS).toEqual([
      "Instagram",
      "Linkedin",
      "From a friend",
      "Facebook",
      "Other",
    ]);
  });

  it("normalizes Indian phone formats to 10 digits and rejects invalid inputs", () => {
    expect(normalizeIndianPhone("9876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizeIndianPhone("919876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("098765 43210")).toBe("9876543210");
    expect(normalizeIndianPhone("98765")).toBe("98765");

    const invalidShort = SubmitLeadPart1RequestSchema.safeParse({
      verificationToken: "tok",
      fullName: "Aarav Mehta",
      phone: "987654321",
      consentAccepted: true,
    });
    expect(invalidShort.success).toBe(false);

    const invalidLong = SubmitLeadPart1RequestSchema.safeParse({
      verificationToken: "tok",
      fullName: "Aarav Mehta",
      phone: "12345678901",
      consentAccepted: true,
    });
    expect(invalidLong.success).toBe(false);
  });

  it("validates Part 1 Other field, consent, and honeypot", () => {
    const missingOther = SubmitLeadPart1RequestSchema.safeParse({
      verificationToken: "tok",
      fullName: "Aarav Mehta",
      phone: "+91 98765 43210",
      fieldOfInterest: "Other",
      fieldOfInterestOther: " ",
      consentAccepted: true,
    });
    expect(missingOther.success).toBe(false);

    const validOther = SubmitLeadPart1RequestSchema.safeParse({
      verificationToken: "tok",
      fullName: "Aarav Mehta",
      phone: "+91 98765 43210",
      fieldOfInterest: "Other",
      fieldOfInterestOther: "Public Policy",
      consentAccepted: true,
    });
    expect(validOther.success).toBe(true);
    if (validOther.success) {
      expect(validOther.data.phone).toBe("9876543210");
    }

    const noConsent = SubmitLeadPart1RequestSchema.safeParse({
      verificationToken: "tok",
      fullName: "Aarav Mehta",
      phone: "9876543210",
      consentAccepted: false,
    });
    expect(noConsent.success).toBe(false);

    const honeypotTriggered = RequestLeadOtpRequestSchema.safeParse({
      email: "bot@example.com",
      websiteHoneypot: "https://spam.example",
    });
    expect(honeypotTriggered.success).toBe(false);
  });

  it("requires discovery call and referral source in Part 2 and formats Sheet cells", () => {
    expect(
      SubmitLeadPart2RequestSchema.safeParse({
        leadToken: "lead-tok",
        priorActions: [],
      }).success,
    ).toBe(false);

    const valid = SubmitLeadPart2RequestSchema.safeParse({
      leadToken: "lead-tok",
      priorActions: [
        "Started reading in my area of interest",
        "Drafted a research idea or proposal outline",
        "Started reading in my area of interest",
      ],
      discoveryCallInterest: "Yes, Definitely",
      referralSource: "Linkedin",
    });
    expect(valid.success).toBe(true);

    expect(
      formatPriorActionsForSheet([
        "Started reading in my area of interest",
        "Drafted a research idea or proposal outline",
        "Started reading in my area of interest",
      ]),
    ).toBe(
      "Drafted a research idea or proposal outline, Started reading in my area of interest",
    );
    expect(formatPriorActionsForSheet([])).toBe("");
    expect(formatFieldOfInterestForSheet("Other", "Public Policy")).toBe(
      "Public Policy",
    );
    expect(formatFieldOfInterestForSheet("Social Science", "ignored")).toBe(
      "Social Science",
    );
  });
});
