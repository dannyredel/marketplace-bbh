/** Only allow redirects to paths on our own site (blocks open redirects like ?next=https://evil.com). */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
