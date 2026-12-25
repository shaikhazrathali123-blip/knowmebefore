import { cookies } from "next/headers";
import { MongoError } from "mongodb";
import { NextResponse } from "next/server";
import { appUrl, googleReady, signIn, stepOf } from "@/lib/auth";
import { NO_DATABASE } from "@/lib/db";

export async function GET(req: Request) {
  const back = (path: string) => NextResponse.redirect(`${appUrl()}${path}`);
  const q = new URL(req.url).searchParams;
  const jar = await cookies();
  const [state, verifier] = (jar.get("kmf_google")?.value ?? "").split(".");
  jar.delete({ name: "kmf_google", path: "/api/auth/google" });
  if (q.get("error")) return back("/"); // they pressed Cancel at Google
  if (!googleReady() || !state || q.get("state") !== state || !q.get("code")) return back("/?error=google");
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        code: q.get("code")!, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${appUrl()}/api/auth/google/callback`, grant_type: "authorization_code", code_verifier: verifier,
      }),
    });
    if (!res.ok) throw new Error(`Google answered ${res.status}`);
    // The token comes straight from Google over HTTPS, so its signature needs no second check.
    const { id_token } = (await res.json()) as { id_token: string };
    const who = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString()) as { aud: string; sub: string; email?: string; email_verified?: boolean };
    if (who.aud !== process.env.GOOGLE_CLIENT_ID || !who.sub) throw new Error("The token is not for this app");
    const user = await signIn(`google:${who.sub}`, who.email_verified ? who.email : undefined);
    return back(stepOf(user));
  } catch (e) {
    console.error("Google sign in failed:", (e as Error).message);
    return back(e instanceof MongoError || (e as Error).message === NO_DATABASE ? "/?error=database" : "/?error=google");
  }
}
