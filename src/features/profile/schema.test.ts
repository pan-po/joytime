import { describe, expect, it } from "vitest";

import { NAME_MAX, displayNameSchema } from "@/features/profile/schema";

describe("displayNameSchema", () => {
  it("should_trim_and_collapse_spaces", () => {
    const result = displayNameSchema.safeParse("  Pan   po ");
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toBe("Pan po");
  });

  it("should_reject_a_name_shorter_than_two_characters", () => {
    expect(displayNameSchema.safeParse("a").success).toBe(false);
  });

  it("should_reject_a_name_longer_than_the_maximum", () => {
    expect(displayNameSchema.safeParse("a".repeat(NAME_MAX + 1)).success).toBe(false);
  });

  it("should_reject_symbols", () => {
    expect(displayNameSchema.safeParse("pan@po").success).toBe(false);
  });

  it("should_accept_korean_letters_and_digits", () => {
    expect(displayNameSchema.safeParse("판포_1").success).toBe(true);
  });
});
