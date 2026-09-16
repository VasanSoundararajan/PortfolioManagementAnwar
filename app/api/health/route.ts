import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { isImageKitConfigured } from "@/lib/imagekit";

export async function GET() {
  try {
    const env = getServerEnv();

    return NextResponse.json(
      {
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
        integrations: {
          supabaseConfigured: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
          imagekitConfigured: isImageKitConfigured(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
