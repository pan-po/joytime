const DATE_TIME = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Timestamps (`timestamptz`) carry an offset, so local-time formatting is correct. */
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}
