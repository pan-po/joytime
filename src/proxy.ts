import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export const LOGIN_PATH = "/login";
export const HOME_PATH = "/games";

/** Routes anyone may open without a session. Everything else needs one. */
const PUBLIC_PATHS = new Set<string>([LOGIN_PATH]);

/**
 * Refreshes the Supabase session and performs an optimistic auth check.
 * Authorization is enforced again by `requireUser()` in pages and by RLS;
 * this only keeps anonymous users out early and sends signed-in users past
 * the login page.
 */
export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.has(pathname);

  // "/" is only a door: signed in → games, otherwise → login. Redirecting here
  // instead of in the page keeps the page statically prerenderable.
  if (pathname === "/") {
    const target = request.nextUrl.clone();
    target.pathname = user ? HOME_PATH : LOGIN_PATH;
    target.search = "";
    return NextResponse.redirect(target);
  }

  if (!isPublic && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = LOGIN_PATH;
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isPublic && user) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = HOME_PATH;
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Run on everything except static assets and image optimisation.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
