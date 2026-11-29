import { safeRedirectPath } from "@/lib/shared/safe-path";

/** Only allow redirects to paths on our own site (blocks open redirects like ?next=https://evil.com or /\evil.com). */
export function safeNext(next: string | null): string {
  return safeRedirectPath(next, "/studio");
}
