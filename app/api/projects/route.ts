import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CreateProjectInputSchema, VideoProject, validateHeroProject } from "@/types";
import { generateUniqueSlug } from "@/utils/slugify";
import { getCorsHeaders } from "@/lib/cors";

// Fallback seed projects if database table is pending migration
const FALLBACK_PROJECTS: VideoProject[] = [
  {
    id: "proj-1",
    title: "Cybernetic Horizon - Sci-Fi Short",
    slug: "cybernetic-horizon",
    description: "An evocative cinematic sci-fi trailer blending neon aesthetics, dystopian world-building, and high-energy sound design.",
    category: "Narrative / Film",
    video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    thumbnail_url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",
    sort_order: 1,
    featured: true,
    published: true,
    is_hero: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "proj-2",
    title: "Apex Velocity - Automotive Commercial",
    slug: "apex-velocity",
    description: "Dynamic high-speed camera tracking, visceral engine acoustics, and aggressive lighting for next-gen electric supercar release.",
    category: "Commercial",
    video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    thumbnail_url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
    sort_order: 2,
    featured: true,
    published: true,
    is_hero: false,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "proj-3",
    title: "Midnight Echoes - Music Video",
    slug: "midnight-echoes",
    description: "Surreal dreamscape visuals, custom lens flares, and rhythmic cutting for alternative electronic artist.",
    category: "Music Video",
    video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    thumbnail_url: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
    sort_order: 3,
    featured: false,
    published: true,
    is_hero: false,
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: "proj-4",
    title: "Luminary Horizon - ImageKit Reel",
    slug: "luminary-horizon-imagekit",
    description: "Cinematic commercial showcase streaming via ImageKit CDN with auto-extracted poster frame.",
    category: "Commercial",
    video_url: "https://ik.imagekit.io/dzho4orn1/portfolio/videos/luminary-horizon.mp4",
    thumbnail_url: "https://ik.imagekit.io/dzho4orn1/portfolio/videos/luminary-horizon.mp4/ik-thumbnail.jpg",
    sort_order: 4,
    featured: true,
    published: true,
    is_hero: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

/**
 * Preflight CORS handler for /api/projects
 */
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

/**
 * Public API: only exposes published projects to unauthenticated callers
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const isFeatured = searchParams.get("featured");

    // Check if user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let query = supabase.from("projects").select("*");

    // Public API rule: Unauthenticated callers strictly only receive published projects
    if (!user) {
      query = query.eq("published", true);
    } else {
      const publishedParam = searchParams.get("published");
      if (publishedParam !== null) {
        query = query.eq("published", publishedParam === "true");
      }
    }

    if (category && category !== "All") {
      query = query.eq("category", category);
    }

    if (isFeatured === "true") {
      query = query.eq("featured", true);
    }

    query = query.order("sort_order", { ascending: true }).order("created_at", { ascending: false });

    const { data, error } = await query;

    const corsHeaders = getCorsHeaders(req.headers.get("origin"));

    if (error) {
      console.warn("Supabase query fallback (projects table may not exist yet):", error.message);
      return NextResponse.json(
        {
          success: true,
          source: "fallback",
          projects: FALLBACK_PROJECTS,
        },
        { headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        success: true,
        source: "supabase",
        projects: data || [],
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("GET /api/projects error:", error);
    const corsHeaders = getCorsHeaders(req.headers.get("origin"));
    return NextResponse.json(
      {
        success: true,
        source: "fallback",
        projects: FALLBACK_PROJECTS,
      },
      { headers: corsHeaders }
    );
  }
}

/**
 * Authenticated API: Only authenticated users can create projects
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // Authenticated guard
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. You must be authenticated to create projects.",
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parseResult = CreateProjectInputSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          errors: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const validated = parseResult.data;

    // Validate hero requirements if marked as hero
    const heroValidation = validateHeroProject({
      is_hero: validated.is_hero,
      published: validated.published,
      video_url: validated.video_url,
    });

    if (!heroValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: heroValidation.error,
        },
        { status: 400 }
      );
    }

    // STRICT SINGLE HERO ENFORCEMENT:
    // If this project is selected as hero, automatically unset is_hero = false on all other projects
    if (validated.is_hero) {
      await supabase
        .from("projects")
        .update({ is_hero: false })
        .eq("is_hero", true);
    }

    // Generate collision-safe unique slug
    const uniqueSlug = await generateUniqueSlug(
      supabase as unknown as Parameters<typeof generateUniqueSlug>[0],
      validated.slug || validated.title
    );

    const projectData = {
      title: validated.title,
      slug: uniqueSlug,
      video_url: validated.video_url,
      drive_file_id: validated.drive_file_id || null,
      thumbnail_url: validated.thumbnail_url || null,
      category: validated.category,
      description: validated.description || null,
      sort_order: validated.sort_order ?? 0,
      featured: validated.featured ?? false,
      published: validated.published ?? true,
      is_hero: validated.is_hero ?? false,
      instagram_url: validated.instagram_url || null,
      youtube_url: validated.youtube_url || null,
      tiktok_url: validated.tiktok_url || null,
      facebook_url: validated.facebook_url || null,
      linkedin_url: validated.linkedin_url || null,
      other_platform_url: validated.other_platform_url || null,
    };

    const { data, error } = await supabase
      .from("projects")
      .insert([projectData])
      .select()
      .single();

    const corsHeaders = getCorsHeaders(req.headers.get("origin"));

    if (error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 400, headers: corsHeaders }
      );
    }

    return NextResponse.json({ success: true, project: data }, { status: 201, headers: corsHeaders });
  } catch (error) {
    const corsHeaders = getCorsHeaders(req.headers.get("origin"));
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
