"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProfileForm } from "@/features/profile/components/profile-form";
import type { ProfileRow } from "@/lib/supabase/types";

/**
 * First-run step: a player without a name sees this on every page and cannot
 * dismiss it (no close button, outside clicks and Escape are ignored) until a
 * valid, unique name is saved.
 */
export function ProfileSetupDialog({ profile }: { profile: ProfileRow }) {
  const [open, setOpen] = useState(true);

  return (
    <Dialog open={open} onOpenChange={() => undefined}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Pick your player name</DialogTitle>
          <DialogDescription>
            Friends will see this name in every game. You can change it later on your profile. The
            photo is optional.
          </DialogDescription>
        </DialogHeader>
        <ProfileForm profile={profile} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
