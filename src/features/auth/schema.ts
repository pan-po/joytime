import { z } from "zod";

export const OTP_LENGTH = 6;

/** Normalised before validation so " Someone@X.COM " and "someone@x.com" are one account. */
export const normalizedEmail = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

/** Step 1: where to send the code. */
export const emailSchema = z.object({
  email: normalizedEmail,
});

/** Step 2: the code from the email. Spaces and dashes are tolerated. */
export const otpSchema = z.object({
  email: normalizedEmail,
  token: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .pipe(
      z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit code`),
    ),
});

export type EmailPayload = z.output<typeof emailSchema>;
export type OtpPayload = z.output<typeof otpSchema>;
