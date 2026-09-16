import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCorsHeaders } from "@/lib/cors";

/**
 * Preflight CORS handler for /api/projects/hero
 */
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

/**
 * GET /api/projects/hero
 * Public endpoint consumed by the portfolio website (e.g. localhost:3000).
 * Returns the single active hero project if published and possessing a valid master video.
 * If no hero is active, returns a clean null payload so the portfolio falls back gracefully.
 */
export async function GET(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req.headers.get("origin"));

  try {
    const supabase = await createClient();

    // Query for the single project marked as is_hero = true and published = true
    const { data, error } = await supabase
      .from("projects")
      .select("id, title, video_url, thumbnail_url, is_hero, published")
      .eq("is_hero", true)
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.warn("Supabase hero query warning:", error.message);
      return NextResponse.json(
        {
          id: null,
          title: null,
          video_url: null,
          poster_url: null,
        },
        { status: 200, headers: corsHeaders }
      );
    }

    // Must be valid hero project with an actual video URL
    if (data && data.video_url && data.video_url.trim()) {
      return NextResponse.json(
        {
          id: data.id,
          title: data.title,
          video_url: data.video_url,
          poster_url: data.thumbnail_url || null,
        },
        { status: 200, headers: corsHeaders }
      );
    }

    // No active hero or video URL is missing
    return NextResponse.json(
      {
        id: null,
        title: null,
        video_url: null,
        poster_url: null,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("GET /api/projects/hero error:", err);
    return NextResponse.json(
      {
        id: null,
        title: null,
        video_url: null,
        poster_url: null,
      },
      { status: 200, headers: corsHeaders }
    );
  }
}
