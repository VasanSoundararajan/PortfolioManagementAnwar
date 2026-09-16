import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getCorsHeaders } from "@/lib/cors";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: Do NOT use getSession() in middleware/server; use getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Handle CORS for /api routes
  if (pathname.startsWith("/api")) {
    const corsHeaders = getCorsHeaders(request.headers.get("origin"));

    // Preflight OPTIONS request
    if (request.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    Object.entries(corsHeaders).forEach(([key, value]) => {
      supabaseResponse.headers.set(key, value);
    });
    return supabaseResponse;
  }

  // 1. Root route ("/"): Unauthenticated -> /login, Authenticated -> /dashboard/projects
  if (pathname === "/") {
    if (!user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      return NextResponse.redirect(redirectUrl);
    } else {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/dashboard/projects";
      return NextResponse.redirect(redirectUrl);
    }
  }

  // 2. Login route ("/login"): Authenticated -> /dashboard/projects (remain in management app)
  if (pathname === "/login") {
    if (user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/dashboard/projects";
      return NextResponse.redirect(redirectUrl);
    }
  }

  // 3. Protected /dashboard routes: Unauthenticated -> /login
  if (pathname.startsWith("/dashboard")) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      return NextResponse.redirect(redirectUrl);
    }
  }

  return supabaseResponse;
}
