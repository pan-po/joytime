import { Suspense } from "react";

import { AppNav } from "@/components/layout/app-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileSetupDialog } from "@/features/profile/components/profile-setup-dialog";
import { emailLocalPart, hasDisplayName } from "@/features/profile/players";
import { getOwnProfile } from "@/features/profile/queries";
import { requireUser } from "@/server/auth";

/**
 * Signed-in shell. Reads cookies, so everything request-bound sits under
 * Suspense (Cache Components). A player without a name gets the blocking
 * setup dialog on top of whatever page they opened.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Suspense fallback={<Skeleton className="h-16 w-full rounded-none" />}>
        <SignedInChrome />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>{children}</Suspense>
      </main>
    </div>
  );
}

async function SignedInChrome() {
  const user = await requireUser("/games");
  const profile = await getOwnProfile(user.id);
  const name = profile?.display_name ?? emailLocalPart(user.email);

  return (
    <>
      <AppNav name={name} avatarUrl={profile?.avatar_url ?? null} />
      {profile && !hasDisplayName(profile) ? <ProfileSetupDialog profile={profile} /> : null}
    </>
  );
}
