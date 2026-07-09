import { NextResponse } from "next/server";
import { buildGoogleAuthUrl } from "@/app/lib/googleOAuth";
import { getAppOrigin } from "@/app/lib/appOrigin";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const origin = getAppOrigin(request);
    const next = searchParams.get("next") || "/profile";
    const redirectUri = `${origin}/api/auth/google/callback`;
    const state = Buffer.from(JSON.stringify({ next })).toString("base64url");
    const authUrl = buildGoogleAuthUrl(redirectUri, state);

    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error("Google auth start error:", error);
    const origin = getAppOrigin(request);
    return NextResponse.redirect(new URL("/profile?auth=error&reason=config", origin));
  }
}
