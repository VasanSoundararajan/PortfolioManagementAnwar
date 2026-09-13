import { NextResponse } from "next/server";
import { generateGoogleAuthUrl, isGoogleDriveConfigured } from "@/lib/google-drive";

export async function GET() {
  try {
    if (!isGoogleDriveConfigured()) {
      return NextResponse.json(
        { error: "Google Drive OAuth client ID and secret are not configured in environment." },
        { status: 400 }
      );
    }

    const url = generateGoogleAuthUrl("portfolio-admin-consent");
    return NextResponse.redirect(url);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to initiate Google OAuth." },
      { status: 500 }
    );
  }
}
