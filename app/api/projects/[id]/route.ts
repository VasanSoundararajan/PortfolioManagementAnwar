import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UpdateProjectInputSchema, validateHeroProject } from "@/types";
import { generateUniqueSlug } from "@/utils/slugify";
import { getCorsHeaders } from "@/lib/cors";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Preflight CORS handler for /api/projects/[id]
 */
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

/**
 * GET: Retrieve single project by ID
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", id)
      .single();

    const corsHeaders = getCorsHeaders(req.headers.get("origin"));

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: "Project not found." },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json({ success: true, project: data }, { headers: corsHeaders });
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

/**
 * PUT: Update project by ID
 */
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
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
          error: "Unauthorized. You must be authenticated to update projects.",
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parseResult = UpdateProjectInputSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          errors: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { ...parseResult.data };

    // Fetch existing project state if needed for validation
    if (updates.is_hero === true || updates.published === false) {
      const { data: existingProject } = await supabase
        .from("projects")
        .select("published, video_url, is_hero")
        .eq("id", id)
        .single();

      if (updates.is_hero === true) {
        const mergedPublished =
          updates.published !== undefined
            ? Boolean(updates.published)
            : existingProject?.published;
        const mergedVideoUrl =
          updates.video_url !== undefined
            ? String(updates.video_url)
            : existingProject?.video_url;

        const heroValidation = validateHeroProject({
          is_hero: true,
          published: mergedPublished,
          video_url: mergedVideoUrl,
        });

        if (!heroValidation.valid) {
          return NextResponse.json(
            { success: false, error: heroValidation.error },
            { status: 400 }
          );
        }

        // STRICT SINGLE HERO ENFORCEMENT:
        // Automatically unset is_hero = false on all other projects
        await supabase
          .from("projects")
          .update({ is_hero: false })
          .eq("is_hero", true)
          .neq("id", id);
      } else if (updates.published === false && existingProject?.is_hero) {
        // Demote from hero if project is being unpublished
        updates.is_hero = false;
      }
    }

    // If slug or title is provided, ensure unique slug excluding this project
    if (updates.slug || updates.title) {
      const candidateTitle = String(updates.slug || updates.title);
      updates.slug = await generateUniqueSlug(
        supabase as unknown as Parameters<typeof generateUniqueSlug>[0],
        candidateTitle,
        id
      );
    }

    const { data, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, project: data });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE: Remove project by ID
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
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
          error: "Unauthorized. You must be authenticated to delete projects.",
        },
        { status: 401 }
      );
    }

    const { error } = await supabase.from("projects").delete().eq("id", id);

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
