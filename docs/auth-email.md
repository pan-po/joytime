# Auth email: Resend + Supabase

joytime signs users in with a 6-digit code sent by email. Supabase Auth sends the
email; Resend delivers it. Nothing in the app code depends on the provider.

## Local

`npm run db:start` applies `supabase/config.jsonc` and the templates in
`supabase/templates/`. Emails are caught by Mailpit at http://127.0.0.1:54324.
Restart the stack (`npm run db:stop && npm run db:start`) after editing a template.

## Production (hosted Supabase project, Free plan is fine)

Supabase's built-in sender is limited to 2 emails per hour, delivers only to your
team's addresses, and on new free projects locks template editing. Custom SMTP
removes all three limits and does not require Pro.

### 1. Resend

1. Create an account at https://resend.com and add your sending domain
   (Domains → Add domain). Add the DKIM/SPF DNS records it shows and wait for
   "Verified".
2. API Keys → Create. Scope "Sending access", your domain. Copy the key once.

### 2. Supabase dashboard → Authentication → Emails → SMTP Settings

| Field              | Value                                                  |
| ------------------ | ------------------------------------------------------ |
| Enable Custom SMTP | on                                                     |
| Sender email       | `hello@<your-domain>` (must be on the verified domain) |
| Sender name        | `joytime`                                              |
| Host               | `smtp.resend.com`                                      |
| Port               | `465`                                                  |
| Username           | `resend`                                               |
| Password           | the Resend API key                                     |

Save. The auth email rate limit becomes 30 per hour; raise it under
Authentication → Rate Limits if needed.

### 3. Supabase dashboard → Authentication → Emails → Templates

Only possible after step 2 on new free projects.

| Template             | Subject                          | Body                                         |
| -------------------- | -------------------------------- | -------------------------------------------- |
| Magic Link           | `Your joytime sign-in code`      | paste `supabase/templates/magic_link.html`   |
| Change Email Address | `Confirm your new joytime email` | paste `supabase/templates/email_change.html` |

Both bodies render `{{ .Token }}`; the app never uses the link variants.

### 4. Supabase dashboard → Authentication → Sign In / Providers → Email

- Email provider: on
- Confirm email: off (the code already proves ownership)
- Secure email change: off (only the new address confirms, matching the profile page)
- OTP length: 6 · OTP expiry: 600 seconds

### 5. URL Configuration

Site URL: the production origin. Redirect URLs: `http://localhost:3000/**` and the
Vercel preview pattern.

## Template design notes

Tables and inline styles (email clients ignore most modern CSS). Palette mirrors the
app's neutral theme: page `#f5f5f5`, card `#ffffff`, ink `#171717`, muted `#737373`,
rule `#e5e5e5`, with a `prefers-color-scheme: dark` override for clients that honour
it. Hidden preheader puts the code in the inbox preview line. Test with Mailpit's
HTML check (message → "HTML Check") before changing structure.
