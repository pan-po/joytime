import { z } from "zod";

/**
 * Environment contract. Parsed once at module load so a misconfigured
 * deployment fails fast instead of at the first request.
 *
 * `NEXT_PUBLIC_*` values are inlined into the browser bundle by Next.js and
 * must be referenced explicitly (no dynamic `process.env[key]`).
 */
const DEFAULT_SITE_URL = "http://localhost:3000";

/**
 * Canonical site origin. Hosting dashboards commonly supply this as an empty
 * string or a bare hostname (`my-site.vercel.app`), so both are normalised:
 * empty falls back to the default, a missing scheme gets `https://`, and a
 * trailing slash is dropped.
 */
const siteUrl = z
  .string()
  .trim()
  .default(DEFAULT_SITE_URL)
  .transform((value) => {
    if (value === "") return DEFAULT_SITE_URL;
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
    return withScheme.replace(/\/+$/, "");
  })
  .pipe(z.url({ protocol: /^https?$/, error: "must be an absolute http(s) origin" }));

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: siteUrl,
});

export type PublicEnv = z.infer<typeof publicSchema>;

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid public environment: ${formatIssues(result.error)}`);
  }
  return result.data;
}

export function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
}

export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});
