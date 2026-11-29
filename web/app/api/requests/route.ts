// POST /api/requests — closed. Per the Mecenas rule, a collector reaches a creator only with a brief (/brief →
// POST /api/briefs), anonymously. Kept as a stub so old clients get a clear answer instead of a 404.
import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json({ ok: false, error: "use_brief" }, { status: 410 });
}
