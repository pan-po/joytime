# Lessons

- **Zod 4 email normalisation**: `z.email().transform(trim/lower)` validates first and rejects
  padded input. Use `z.string().trim().toLowerCase().pipe(z.email())` (see `normalizedEmail`).
- **Generated DB types are overwritten**: `npm run db:types` replaces `database.types.ts`
  wholesale. Row aliases live in `src/lib/supabase/types.ts`, never in the generated file.
- **Next route types lag new routes**: `PageProps<"/new-route">` fails typecheck until
  `next typegen` (or `next dev`/`build`) runs. Run `npx next typegen` after adding a route.
- **Supabase CLI 3.x** writes `supabase/config.jsonc` (not `config.toml`). Email templates
  go under `auth.email.template.<name>.content_path`; OTP codes need `{{ .Token }}`.
- **create-next-app @types/node@^20** conflicts with Vitest 5 / Vite 8 peers; pin `@types/node@^24`.
- **React 19 resets forms after every action, failed ones included.** Uncontrolled inputs are
  wiped and radios snap back to `defaultChecked` while component state keeps the old choice,
  so the next submit sends stale values. Keep the submitted value in a hidden input bound to
  state, make text inputs controlled, and `key` any radio group on the action result.
- **Base UI Button + `render={<Link/>}`** needs `nativeButton={false}`; the project's Button
  now infers it when `render` is passed.
- **Turbopack workspace root**: a copy of the project cannot share `node_modules` via a
  junction; files outside the root are not compiled. Give a verification copy its own `npm ci`.
