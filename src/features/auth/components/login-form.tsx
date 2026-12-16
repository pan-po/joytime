"use client";

import { useActionState, useState } from "react";

import { Field, fieldAria } from "@/components/forms/field";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestOtp, verifyOtp } from "@/features/auth/actions";
import { OTP_LENGTH } from "@/features/auth/schema";
import { idleResult } from "@/lib/action-result";

interface LoginFormProps {
  nextPath: string;
}

/**
 * Two steps on one card: ask for the email, then for the code we sent.
 * The email step's success result carries the normalised email forward;
 * "Use another email" re-mounts the email step with a fresh action state.
 */
export function LoginForm({ nextPath }: LoginFormProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <EmailThenCode key={attempt} nextPath={nextPath} onRestart={() => setAttempt((n) => n + 1)} />
  );
}

function EmailThenCode({ nextPath, onRestart }: LoginFormProps & { onRestart: () => void }) {
  const [requested, requestAction] = useActionState(requestOtp, idleResult);
  // Controlled: React resets uncontrolled fields after a form action, which
  // would wipe the address when sending fails and the user wants to retry.
  const [draft, setDraft] = useState("");
  const email = requested.status === "success" ? requested.data?.email : undefined;

  if (email) return <CodeStep email={email} nextPath={nextPath} onChangeEmail={onRestart} />;

  const errors = requested.status === "error" ? requested.fieldErrors : undefined;
  return (
    <form action={requestAction} className="space-y-5" noValidate>
      <FormMessage state={requested} />
      <Field name="email" label="Email" errors={errors?.email}>
        <Input
          {...fieldAria("email", errors?.email)}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          autoFocus
          required
        />
      </Field>
      <SubmitButton className="w-full" pendingLabel="Sending code…">
        Send me a code
      </SubmitButton>
    </form>
  );
}

function CodeStep({
  email,
  nextPath,
  onChangeEmail,
}: {
  email: string;
  nextPath: string;
  onChangeEmail: () => void;
}) {
  const [state, formAction] = useActionState(verifyOtp, idleResult);
  const [resend, resendAction] = useActionState(requestOtp, idleResult);
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        We sent a {OTP_LENGTH}-digit code to{" "}
        <span className="font-medium text-foreground">{email}</span>.
      </p>
      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={nextPath} />
        <FormMessage state={state} />
        <Field name="token" label="Code" errors={errors?.token}>
          <Input
            {...fieldAria("token", errors?.token)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={OTP_LENGTH + 2}
            placeholder="123456"
            className="text-center text-lg tracking-[0.4em]"
            autoFocus
            required
          />
        </Field>
        <SubmitButton className="w-full" pendingLabel="Checking…">
          Sign in
        </SubmitButton>
      </form>
      <div className="flex items-center justify-between text-sm">
        <form action={resendAction}>
          <input type="hidden" name="email" value={email} />
          <SubmitButton variant="link" size="sm" pendingLabel="Sending…">
            Send a new code
          </SubmitButton>
        </form>
        <Button variant="link" size="sm" onClick={onChangeEmail}>
          Use another email
        </Button>
      </div>
      <FormMessage state={resend} />
    </div>
  );
}
