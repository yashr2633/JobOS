/** Canonical origins used by the browser-based Supabase OAuth callbacks. */
export const PRODUCTION_APP_ORIGIN = "https://jobtrackos.online";
export const VERCEL_APP_ORIGIN = "https://jobtrackos.vercel.app";
export const LOCAL_APP_ORIGIN = "http://localhost:3000";

/** Keep a validated callback destination on the host the browser actually used. */
export function supabaseCallbackRedirectLocation(requestOrigin: string, destination: string): string {
  return requestOrigin === VERCEL_APP_ORIGIN
    ? new URL(destination, PRODUCTION_APP_ORIGIN).href
    : destination;
}

/**
 * Build the Supabase Auth callback from the browser's current origin.
 *
 * The production and local origins are explicit so this policy can be tested,
 * while preview and custom domains continue to follow the browser origin. The
 * caller supplies `next` only after applying the existing same-origin path
 * guard.
 */
export function buildSupabaseOAuthCallbackUrl(
  browserOrigin: string,
  next?: string
): string {
  const parsedOrigin = new URL(browserOrigin).origin;
  // Normalize both production origins to the canonical custom domain
  const origin =
    parsedOrigin === PRODUCTION_APP_ORIGIN || parsedOrigin === VERCEL_APP_ORIGIN
      ? PRODUCTION_APP_ORIGIN
      : parsedOrigin === LOCAL_APP_ORIGIN
        ? LOCAL_APP_ORIGIN
        : parsedOrigin;
  const callbackUrl = new URL("/auth/callback", origin);

  if (next !== undefined) callbackUrl.searchParams.set("next", next);
  return callbackUrl.toString();
}
