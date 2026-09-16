import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isImageKitConfigured, uploadVideoToImageKit } from "@/lib/imagekit";

// Supported video formats and MIME types
const ALLOWED_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime", // .mov
]);

const ALLOWED_EXTENSIONS = new Set(["mp4", "webm", "mov"]);

// 100MB maximum video size
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // 1. Authenticated Guard: Only authenticated management users may upload videos
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. You must be signed in to upload videos.",
        },
        { status: 401 }
      );
    }

    // 2. ImageKit Configuration Check
    if (!isImageKitConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "ImageKit is not fully configured. Please set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in .env.local.",
        },
        { status: 500 }
      );
    }

    // 3. Extract FormData payload
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const slug = formData.get("slug") as string | null;
    const title = formData.get("title") as string | null;

    if (!file || typeof file === "string") {
      return NextResponse.json(
        {
          success: false,
          error: "No video file provided for upload.",
        },
        { status: 400 }
      );
    }

    // 4. Validate File Size
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: `File size exceeds the 100MB limit. Provided size: ${(file.size / (1024 * 1024)).toFixed(1)}MB.`,
        },
        { status: 400 }
      );
    }

    // 5. Validate File Type and Extension
    const rawFileName = file.name || "video.mp4";
    const extension = rawFileName.split(".").pop()?.toLowerCase() || "";

    const isMimeValid = ALLOWED_MIME_TYPES.has(file.type);
    const isExtValid = ALLOWED_EXTENSIONS.has(extension);

    if (!isMimeValid && !isExtValid) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid file format (${file.type || extension}). Supported formats: mp4, webm, mov.`,
        },
        { status: 400 }
      );
    }

    // 6. Generate a stable, collision-safe filename using slug, title, or project reference
    const baseSlug = (slug || title || rawFileName.replace(/\.[^/.]+$/, ""))
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const finalExt = isExtValid ? extension : "mp4";
    const stableFileName = `${baseSlug || "video"}-${Date.now()}.${finalExt}`;

    // 7. Execute Server-Side Upload to ImageKit
    const result = await uploadVideoToImageKit({
      file,
      fileName: stableFileName,
      folder: "/portfolio/videos/",
    });

    return NextResponse.json({
      success: true,
      data: {
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        fileId: result.fileId,
        name: result.name,
        size: result.size,
      },
    });
  } catch (error) {
    console.error("ImageKit upload handler error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to upload video to ImageKit.",
      },
      { status: 500 }
    );
  }
}
