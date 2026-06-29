import { NextResponse } from "next/server";
import {
  ADMIN_EMAIL,
  generateOtp,
  storeOtp,
  verifyOtp,
  setAdminSession,
  clearAdminSession,
  getAdminSession,
  isAuthorizedEmail,
  normalizeEmail
} from "@/app/lib/adminAuth";
import { sendAdminOtpEmail } from "@/app/lib/mailSender";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, authenticated: false });
    }
    return NextResponse.json({
      success: true,
      authenticated: true,
      email: session.email
    });
  } catch (error) {
    console.error("Admin session check error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, email, otp } = body;

    if (action === "send-otp") {
      const normalized = normalizeEmail(email);

      if (!normalized) {
        return NextResponse.json({ success: false, error: "Email is required." }, { status: 400 });
      }

      if (!isAuthorizedEmail(normalized)) {
        return NextResponse.json(
          { success: false, error: "Access denied. This email is not authorized for admin access." },
          { status: 403 }
        );
      }

      const code = generateOtp();
      storeOtp(normalized, code);

      try {
        await sendAdminOtpEmail(ADMIN_EMAIL, code);
      } catch (mailError) {
        console.error("Failed to send admin OTP email:", mailError);
        return NextResponse.json(
          {
            success: false,
            error: mailError.message || "Failed to send OTP email. Check SMTP settings."
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `A 6-digit code has been sent to ${ADMIN_EMAIL}.`
      });
    }

    if (action === "verify-otp") {
      const normalized = normalizeEmail(email);

      if (!normalized || !otp) {
        return NextResponse.json(
          { success: false, error: "Email and OTP are required." },
          { status: 400 }
        );
      }

      if (!isAuthorizedEmail(normalized)) {
        return NextResponse.json(
          { success: false, error: "Access denied. This email is not authorized for admin access." },
          { status: 403 }
        );
      }

      if (!verifyOtp(normalized, otp)) {
        return NextResponse.json(
          { success: false, error: "Invalid or expired OTP. Please try again." },
          { status: 401 }
        );
      }

      await setAdminSession(normalized);

      return NextResponse.json({
        success: true,
        message: "Authentication successful.",
        email: normalized
      });
    }

    if (action === "logout") {
      await clearAdminSession();
      return NextResponse.json({ success: true, message: "Logged out." });
    }

    return NextResponse.json({ success: false, error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("Admin auth error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
