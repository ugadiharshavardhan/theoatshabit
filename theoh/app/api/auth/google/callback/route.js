import { NextResponse } from "next/server";
import { exchangeGoogleCode } from "@/app/lib/googleOAuth";
import { establishSessionForEmail } from "@/app/lib/establishSession";
import { supabase } from "@/app/lib/supabaseClient";
import { normalizeUserEmail } from "@/app/lib/userAuth";
import { profileNeedsPhone } from "@/app/lib/userRegistration";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const stateRaw = searchParams.get("state");
  const oauthError = searchParams.get("error");

  if (oauthError || !code) {
    return NextResponse.redirect(new URL("/profile?auth=error", origin));
  }

  let nextPath = "/profile";
  try {
    if (stateRaw) {
      const parsed = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
      if (parsed?.next && String(parsed.next).startsWith("/")) {
        nextPath = parsed.next;
      }
    }
  } catch {
    // keep default next path
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const googleProfile = await exchangeGoogleCode(code, redirectUri);
    const email = normalizeUserEmail(googleProfile.email);

    const { data: registeredProfile, error: profileError } = await supabase
      .from("user_details")
      .select("user_id, phone")
      .eq("email", email)
      .maybeSingle();

    if (profileError) throw profileError;

    if (!registeredProfile?.user_id) {
      return NextResponse.redirect(new URL("/profile?auth=signup_required", origin));
    }

    const { data: authData, error: authError } = await supabase.auth.admin.getUserById(
      registeredProfile.user_id
    );

    if (authError || !authData?.user) {
      return NextResponse.redirect(new URL("/profile?auth=signup_required", origin));
    }

    await establishSessionForEmail(email, {
      idToken: googleProfile.idToken,
    });

    const needsPhone = profileNeedsPhone(registeredProfile, registeredProfile.user_id);
    const redirectUrl = new URL(nextPath, origin);
    if (needsPhone) {
      redirectUrl.searchParams.set("auth", "phone_required");
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error("Google auth callback error:", error);
    return NextResponse.redirect(new URL("/profile?auth=error", origin));
  }
}
