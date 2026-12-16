/**
 * Flatten a `FormData` into a plain object for Zod.
 * File entries are skipped (uploads are read separately). Repeated keys keep
 * the last value, which matches how a single-value form field behaves.
 */
export function formDataToObject(formData: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

/** Read a string field; returns null when missing, empty or not a string. */
export function formString(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  return typeof value === "string" && value.length > 0 ? value : null;
}
