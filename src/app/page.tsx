import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { LOGIN_PATH } from "@/proxy";

/**
 * Static fallback for "/". The proxy redirects every visitor (to /games when
 * signed in, else /login), so this only renders if the proxy is bypassed.
 */
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Image src="/logo.png" alt="" width={112} height={112} priority className="size-28 rounded-full" />
      <p className="text-3xl font-semibold tracking-tight">joytime</p>
      <p className="max-w-sm text-sm text-muted-foreground">Play board games with friends.</p>
      <Button render={<Link href={LOGIN_PATH} />}>Sign in</Button>
    </main>
  );
}
