// Switch between the two experiences of one account: /mode?to=studio (artist) or /mode?to=buy (marketplace).
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE } from "@/lib/server/roles";

export function GET(request: NextRequest) {
  const studio = request.nextUrl.searchParams.get("to") === "studio";
  const res = NextResponse.redirect(new URL(studio ? "/studio" : "/", request.url));
  res.cookies.set(ROLE_COOKIE, studio ? "artist" : "buyer", { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  return res;
}
