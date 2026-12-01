import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildSupabaseOAuthCallbackUrl,
  LOCAL_APP_ORIGIN,
  PRODUCTION_APP_ORIGIN,
  supabaseCallbackRedirectLocation,
  VERCEL_APP_ORIGIN,
} from "./oauthRedirect.ts";

test("Google production callback uses the canonical production origin", () => {
  assert.equal(
    buildSupabaseOAuthCallbackUrl(PRODUCTION_APP_ORIGIN, "/applications"),
    "https://jobtrackos.online/auth/callback?next=%2Fapplications"
  );
});

test("Vercel app origin is normalized to the canonical production domain", () => {
  assert.equal(
    buildSupabaseOAuthCallbackUrl(VERCEL_APP_ORIGIN, "/applications"),
    "https://jobtrackos.online/auth/callback?next=%2Fapplications"
  );
});

test("Google local callback preserves the localhost origin", () => {
  assert.equal(
    buildSupabaseOAuthCallbackUrl(LOCAL_APP_ORIGIN),
    "http://localhost:3000/auth/callback"
  );
});

test("OAuth completion stays on the browser host behind a hosting proxy", () => {
  const destination = "/login?auth_error=missing_code";
  assert.equal(supabaseCallbackRedirectLocation("https://deploy-id--jobtrackos.netlify.app", destination), destination);
  assert.equal(supabaseCallbackRedirectLocation(VERCEL_APP_ORIGIN, destination), `https://jobtrackos.online${destination}`);
});

test("OAuth source guard keeps localhost out of the Supabase production path", () => {
  const read = (relativePath: string): string =>
    readFileSync(join(process.cwd(), relativePath), "utf8");
  const gmailOAuth = read("src/lib/gmail/oauth.ts");
  const login = read("src/app/(auth)/login/LoginForm.tsx");
  const signup = read("src/app/(auth)/signup/page.tsx");

  assert.match(gmailOAuth, /VERCEL_ENV\s*===\s*["']production["']/);
  assert.match(gmailOAuth, /https:\/\/jobtrackos\.online\/api\/gmail\/callback/);
  assert.doesNotMatch(login, /localhost/);
  assert.doesNotMatch(signup, /localhost/);
  assert.match(login, /buildSupabaseOAuthCallbackUrl/);
  assert.match(signup, /buildSupabaseOAuthCallbackUrl/);
});
