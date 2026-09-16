import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isImageKitConfigured,
  getImageKitConfig,
  getImageKitAuthParameters,
} from "@/lib/imagekit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/imagekit/auth
 * Generates temporary client-side authentication parameters (token, expire, signature, publicKey)
 * for direct browser-to-ImageKit file uploads.
 * 
 * Security:
 * - Only authenticated Portfolio Management users may request upload signatures.
 * - IMAGEKIT_PRIVATE_KEY is never exposed or returned.
 */
export async function GET() {
  try {
    const supabase = await createClient();

    // 1. Session Guard: User must be authenticated to request upload signatures
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. You must be signed in to request upload authentication.",
        },
        { status: 401 }
      );
    }

    // 2. Configuration Check
    if (!isImageKitConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: "ImageKit credentials are not configured on the server.",
        },
        { status: 500 }
      );
    }

    // 3. Generate Temporary Auth Parameters
    const config = getImageKitConfig();
    const authParams = getImageKitAuthParameters();

    // 4. Return client-safe parameters (never return privateKey!)
    return NextResponse.json({
      token: authParams.token,
      expire: authParams.expire,
      signature: authParams.signature,
      publicKey: config.publicKey,
    });
  } catch (error) {
    console.error("ImageKit client auth error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate ImageKit upload authentication parameters.",
      },
      { status: 500 }
    );
  }
}
