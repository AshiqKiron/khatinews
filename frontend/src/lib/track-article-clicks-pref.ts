import { sessionHasProAccess } from "@/lib/pro-session";

/** Pro users are tracked automatically; uses the tab session flag set by `useProAccess`. */
export function isArticleClickTrackingActive(): boolean {
  return sessionHasProAccess();
}