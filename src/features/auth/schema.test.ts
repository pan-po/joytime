import { describe, expect, it } from "vitest";

import { emailSchema, otpSchema } from "@/features/auth/schema";

describe("emailSchema", () => {
  it("should_lowercase_and_trim_the_email", () => {
    const result = emailSchema.safeParse({ email: "  Someone@Example.COM " });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.email).toBe("someone@example.com");
  });

  it("should_reject_an_invalid_email", () => {
    expect(emailSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
});

describe("otpSchema", () => {
  it("should_accept_a_six_digit_code_with_spaces", () => {
    const result = otpSchema.safeParse({ email: "a@b.co", token: "123 456" });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.token).toBe("123456");
  });

  it("should_reject_a_code_of_the_wrong_length", () => {
    expect(otpSchema.safeParse({ email: "a@b.co", token: "12345" }).success).toBe(false);
  });

  it("should_reject_a_code_with_letters", () => {
    expect(otpSchema.safeParse({ email: "a@b.co", token: "12a456" }).success).toBe(false);
  });
});
