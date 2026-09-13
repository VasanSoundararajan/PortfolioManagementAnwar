import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { browsePortfolio, isGoogleDriveConfigured, getRootPortfolioFolderId } from "@/lib/google-drive";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Authenticated guard
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. You must be authenticated to browse Google Drive.",
        },
        { status: 401 }
      );
    }

    if (!isGoogleDriveConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: "Google Drive OAuth is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
          configured: false,
        },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const folderId = searchParams.get("folderId") || undefined;

    const result = await browsePortfolio(folderId);

    return NextResponse.json({
      success: true,
      configured: true,
      data: result,
      rootFolderId: getRootPortfolioFolderId(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to browse Google Drive.";
    console.error("Google Drive browse error:", message);

    return NextResponse.json(
      {
        success: false,
        error: message,
        configured: isGoogleDriveConfigured(),
      },
      { status: 500 }
    );
  }
}
