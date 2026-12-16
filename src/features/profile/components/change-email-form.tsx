"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Field, fieldAria } from "@/components/forms/field";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestEmailChange, verifyEmailChange } from "@/features/profile/actions";
import { idleResult } from "@/lib/action-result";

/** Email change in two steps: new address → code from the new inbox. */
export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <ChangeEmailSteps
      key={attempt}
      currentEmail={currentEmail}
      onRestart={() => setAttempt((n) => n + 1)}
    />
  );
}

function ChangeEmailSteps({
  currentEmail,
  onRestart,
}: {
  currentEmail: string;
  onRestart: () => void;
}) {
  const router = useRouter();
  const [requested, requestAction] = useActionState(requestEmailChange, idleResult);
  const [verified, verifyAction] = useActionState(verifyEmailChange, idleResult);
  const pendingEmail = requested.status === "success" ? requested.data?.email : undefined;

  useEffect(() => {
    if (verified.status !== "success") return;
    router.refresh();
    onRestart();
  }, [verified, router, onRestart]);

  if (pendingEmail) {
    const errors = verified.status === "error" ? verified.fieldErrors : undefined;
    return (
      <form action={verifyAction} className="space-y-4" noValidate>
        <input type="hidden" name="email" value={pendingEmail} />
        <FormMessage state={verified} />
        <p className="text-sm text-muted-foreground">
          We sent a code to <span className="font-medium text-foreground">{pendingEmail}</span>.
        </p>
        <Field name="token" label="Code" errors={errors?.token}>
          <Input
            {...fieldAria("token", errors?.token)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            placeholder="123456"
            autoFocus
            required
          />
        </Field>
        <div className="flex gap-2">
          <SubmitButton pendingLabel="Checking…">Confirm new email</SubmitButton>
          <Button type="button" variant="ghost" onClick={onRestart}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  const errors = requested.status === "error" ? requested.fieldErrors : undefined;
  return (
    <form action={requestAction} className="space-y-4" noValidate>
      <FormMessage state={requested} />
      <Field
        name="email"
        label="New email"
        hint={`Currently ${currentEmail}. We will send a code to the new address.`}
        errors={errors?.email}
      >
        <Input
          {...fieldAria("email", errors?.email)}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
        />
      </Field>
      <SubmitButton pendingLabel="Sending…">Send code</SubmitButton>
    </form>
  );
}
