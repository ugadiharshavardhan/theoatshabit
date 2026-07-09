import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabaseClient";
import { normalizeUserEmail } from "@/app/lib/userAuth";
import { upsertUserProfile } from "@/app/lib/userProfileSync";
import { findAuthUserByEmail } from "@/app/lib/authUserLookup";

async function finalizeRegistration(userId, { email, password, fullName }) {
  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      auth_provider: "email",
    },
  });

  if (updateError) {
    throw updateError;
  }

  const profile = await upsertUserProfile({
    userId,
    email,
    fullName,
    authProvider: "email",
  });

  return profile;
}

function isFullyRegistered(existing) {
  return (
    existing?.user &&
    existing?.profile?.user_id &&
    existing.profile.user_id === existing.user.id
  );
}

export async function POST(request) {
  try {
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Database unavailable." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const email = normalizeUserEmail(body.email);
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "A valid email address is required." },
        { status: 400 }
      );
    }

    if (!fullName) {
      return NextResponse.json(
        { success: false, error: "Full name is required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await findAuthUserByEmail(email);

    if (isFullyRegistered(existing)) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    // Auth user exists in auth.users but user_details was never created — finish setup
    if (existing?.user) {
      const profile = await finalizeRegistration(existing.user.id, {
        email,
        password,
        fullName,
      });

      return NextResponse.json({
        success: true,
        message: "Account setup completed successfully.",
        profile,
        recovered: true,
      });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        auth_provider: "email",
      },
    });

    if (error) {
      const message = error.message || "Could not create account.";
      if (/already registered|already exists|duplicate/i.test(message)) {
        const retry = await findAuthUserByEmail(email);
        if (retry?.user) {
          const profile = await finalizeRegistration(retry.user.id, {
            email,
            password,
            fullName,
          });
          return NextResponse.json({
            success: true,
            message: "Account setup completed successfully.",
            profile,
            recovered: true,
          });
        }

        return NextResponse.json(
          { success: false, error: "An account with this email already exists. Please sign in." },
          { status: 409 }
        );
      }
      throw error;
    }

    const profile = await upsertUserProfile({
      userId: data.user.id,
      email,
      fullName,
      authProvider: "email",
    });

    return NextResponse.json({
      success: true,
      message: "Account created successfully.",
      profile,
    });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Registration failed." },
      { status: 500 }
    );
  }
}
