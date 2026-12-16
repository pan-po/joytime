"use client";

import { BotIcon, GlobeIcon, PlusIcon, UserPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Field, fieldAria } from "@/components/forms/field";
import { FormMessage } from "@/components/forms/form-message";
import { NativeSelect } from "@/components/forms/native-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { type GameRef, createMatch } from "@/features/omok/actions";
import { BOARD_SIZE_DEFAULT, BOARD_SIZE_MAX, BOARD_SIZE_MIN } from "@/features/omok/engine";
import { BOT_LEVEL_LABELS, OMOK_PATH } from "@/features/omok/lobby";
import { BOT_LEVELS } from "@/features/omok/row";
import { type MatchMode } from "@/features/omok/schema";
import { useDialogOpen } from "@/hooks/use-dialog-open";
import { type ActionResult, idleResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

const BOARD_SIZES = Array.from(
  { length: BOARD_SIZE_MAX - BOARD_SIZE_MIN + 1 },
  (_, index) => BOARD_SIZE_MIN + index,
);

const MODES: Array<{ value: MatchMode; label: string; hint: string; icon: typeof BotIcon }> = [
  { value: "bot", label: "Bot", hint: "Play right now", icon: BotIcon },
  { value: "open", label: "Open", hint: "Anyone can join", icon: GlobeIcon },
  { value: "invite", label: "Friend", hint: "By name or email", icon: UserPlusIcon },
];

/** "New match" button and its dialog. The form unmounts on close, so it resets. */
export function NewMatchDialog() {
  const [open, setOpen] = useDialogOpen();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" /> New match
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New match</DialogTitle>
          <DialogDescription>Exactly five in a row wins. Black moves first.</DialogDescription>
        </DialogHeader>
        <NewMatchForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function NewMatchForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  // Navigate from inside the action, once per successful submit. An effect
  // keyed on the result would replay whenever the hub is shown again (the
  // App Router keeps it mounted in a hidden <Activity>, and the closing
  // dialog's form never unmounts while hidden), sending the player straight
  // back into the game they just left.
  const [state, formAction] = useActionState(
    async (previous: ActionResult<GameRef>, formData: FormData) => {
      const result = await createMatch(previous, formData);
      if (result.status === "success" && result.data) {
        onDone();
        router.push(`${OMOK_PATH}/${result.data.id}`);
      }
      return result;
    },
    idleResult,
  );
  const [mode, setMode] = useState<MatchMode>("bot");
  // React resets the form after every action, including a failed one. The
  // mode travels in a hidden input (immune to reset) and the friend field is
  // controlled, so a typo does not throw the user back to "Bot".
  const [opponent, setOpponent] = useState("");
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="mode" value={mode} />

      {/* Remount after each action result so the native radios match `mode` again. */}
      <fieldset key={JSON.stringify(state)} className="space-y-2">
        <legend className="text-sm font-medium">Opponent</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(({ value, label, hint, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-3 text-center transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                mode === value ? "border-foreground bg-muted" : "border-border hover:bg-muted/50",
              )}
            >
              <input
                type="radio"
                name="mode-choice"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <Icon className="size-5" aria-hidden="true" />
              <span className="text-sm font-medium">{label}</span>
              <span className="text-[11px] text-muted-foreground">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "bot" ? (
        <Field name="botLevel" label="Bot strength" errors={errors?.botLevel}>
          <NativeSelect {...fieldAria("botLevel", errors?.botLevel)} defaultValue="normal">
            {BOT_LEVELS.map((level) => (
              <option key={level} value={level}>
                {BOT_LEVEL_LABELS[level]}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}

      {mode === "invite" ? (
        <Field
          name="opponent"
          label="Friend's name or email"
          hint="They must have signed in once and picked a name."
          errors={errors?.opponent}
        >
          <Input
            {...fieldAria("opponent", errors?.opponent)}
            placeholder="Panpo or panpo@example.com"
            autoComplete="off"
            value={opponent}
            onChange={(event) => setOpponent(event.target.value)}
            autoFocus
          />
        </Field>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="boardSize" label="Board size" errors={errors?.boardSize}>
          <NativeSelect
            {...fieldAria("boardSize", errors?.boardSize)}
            defaultValue={String(BOARD_SIZE_DEFAULT)}
          >
            {BOARD_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} × {size}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field name="color" label="You play" errors={errors?.color}>
          <NativeSelect {...fieldAria("color", errors?.color)} defaultValue="black">
            <option value="black">Black (moves first)</option>
            <option value="white">White</option>
          </NativeSelect>
        </Field>
      </div>

      <SubmitButton className="w-full" pendingLabel="Creating…">
        {mode === "bot" ? "Play the bot" : mode === "open" ? "Open the table" : "Send invitation"}
      </SubmitButton>
    </form>
  );
}
