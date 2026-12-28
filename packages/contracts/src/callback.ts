import { z } from "zod";

export const CALLBACK_TIMEZONE = "IST";
export const CALLBACK_MAX_MESSAGE_LENGTH = 500;

export const CallbackSlotSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  time24: z.string().regex(/^\d{2}:\d{2}$/),
  available: z.boolean(),
});

export const CallbackRequestSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a preferred date."),
  timeSlot: z.string().trim().min(1, "Please choose an available time slot."),
  message: z
    .string()
    .trim()
    .max(
      CALLBACK_MAX_MESSAGE_LENGTH,
      `Message must be ${CALLBACK_MAX_MESSAGE_LENGTH} characters or fewer.`,
    )
    .optional()
    .default(""),
});

export type CallbackSlotDto = z.infer<typeof CallbackSlotSchema>;
export type CallbackRequestInput = z.input<typeof CallbackRequestSchema>;
export type CallbackRequestDto = z.output<typeof CallbackRequestSchema>;
