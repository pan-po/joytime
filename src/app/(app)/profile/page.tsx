import { UserRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangeEmailForm } from "@/features/profile/components/change-email-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getOwnProfile } from "@/features/profile/queries";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Profile" };

/**
 * Header and card frames are static; the forms need the viewer's row, so
 * they stream in behind a Suspense boundary inside this segment.
 */
export default function ProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="You"
        title="Profile"
        description="How other players see you."
        icon={<UserRoundIcon />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Name and photo</CardTitle>
            <CardDescription>Shown on every board and in every result.</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-48 w-full" />}>
              <ProfileSection />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Email</CardTitle>
            <CardDescription>You sign in with a code sent to this address.</CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-28 w-full" />}>
              <EmailSection />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

async function loadProfile() {
  const user = await requireUser("/profile");
  const profile = await getOwnProfile(user.id);
  if (!profile) notFound();
  return profile;
}

async function ProfileSection() {
  const profile = await loadProfile();
  return <ProfileForm profile={profile} />;
}

async function EmailSection() {
  const profile = await loadProfile();
  return <ChangeEmailForm currentEmail={profile.email} />;
}
