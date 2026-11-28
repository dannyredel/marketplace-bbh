// Runs before every page request: refreshes the Supabase login session and sets tracking cookies.
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { ANON_COOKIE, ANON_MAX_AGE, REF_COOKIE, REF_MAX_AGE, cleanRef, logEvent } from "@/lib/server/tracking";

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  let response = NextResponse.next({ request });

  // 1. Keep the login session fresh (pattern from @supabase/ssr).
  if (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );
    await supabase.auth.getClaims();
  }

  // 2. Channel tracking. First ref wins; a visitor keeps the channel they first arrived from.
  const refParam = cleanRef(request.nextUrl.searchParams.get("ref"));
  const existingRef = cleanRef(request.cookies.get(REF_COOKIE)?.value);
  let anonId = request.cookies.get(ANON_COOKIE)?.value;
  const firstVisit = !anonId;

  if (!anonId) {
    anonId = crypto.randomUUID();
    response.cookies.set(ANON_COOKIE, anonId, { path: "/", maxAge: ANON_MAX_AGE, sameSite: "lax" });
  }
  const newRef = refParam && !existingRef;
  if (newRef) {
    response.cookies.set(REF_COOKIE, refParam, { path: "/", maxAge: REF_MAX_AGE, sameSite: "lax" });
  }

  // 3. Log a visit for new visitors and for anyone arriving with their first ?ref=.
  //    Skip /auth/* (magic-link landings), which are not real visits.
  const isAuthPath = request.nextUrl.pathname.startsWith("/auth/");
  if ((firstVisit || newRef) && !isAuthPath) {
    event.waitUntil(
      logEvent({
        name: "visit",
        anon_id: anonId,
        ref: existingRef ?? refParam ?? "direct",
        properties: { path: request.nextUrl.pathname, ref_param: refParam },
      }),
    );
  }

  return response;
}

export const config = {
  // Pages only: skip static files, images and API routes.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
