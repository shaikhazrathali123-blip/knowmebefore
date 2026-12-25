import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { appUrl, googleReady } from "@/lib/auth";

/** Sends the person to Google. `state` and the PKCE code prove the answer belongs to this browser. */
export async function GET(req: Request) {
  // Start on the address Google sends people back to: a cookie from another address would be missing there. Only once, so it cannot go round in circles.
  const again = new URL(req.url).searchParams.has("again");
  if (!again && req.headers.get("host") !== new URL(appUrl()).host) return NextResponse.redirect(`${appUrl()}/api/auth/google?again=1`);
  if (!googleReady()) return NextResponse.redirect(`${appUrl()}/?error=google-off`);
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  (await cookies()).set("kmf_google", `${state}.${verifier}`, { httpOnly: true, sameSite: "lax", secure: appUrl().startsWith("https:"), path: "/api/auth/google", maxAge: 600 });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${appUrl()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email",
    prompt: "select_account",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return NextResponse.redirect(url);
}
