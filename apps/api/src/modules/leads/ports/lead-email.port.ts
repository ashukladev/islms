export const LEAD_EMAIL_PORT = Symbol("LEAD_EMAIL_PORT");

export interface LeadEmailDeliveryResult {
  deliveryMode: "resend" | "dev_console";
}

export interface LeadEmailPort {
  sendOtp(input: {
    email: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<LeadEmailDeliveryResult>;
}
