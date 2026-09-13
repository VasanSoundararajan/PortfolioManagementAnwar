import { z } from "zod";

/**
 * Server-only environment variables schema.
 * NEVER expose these to the client or prefix with NEXT_PUBLIC_.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  AUTH_SECRET: z.string().min(16).default("dev-fallback-secret-key-min-16-chars"),
  ADMIN_EMAIL: z.string().email().optional().default("admin@portfolio.local"),
  
  // Supabase Server Secret
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required for server operations").optional(),
  
  // Google Drive Credentials
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
  GOOGLE_DRIVE_PORTFOLIO_FOLDER_ID: z.string().optional(),
  GOOGLE_DRIVE_REFRESH_TOKEN: z.string().optional(),
  
  // Aliases for compatibility
  GOOGLE_DRIVE_CLIENT_ID: z.string().optional(),
  GOOGLE_DRIVE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().optional(),

  // CORS Configuration
  CORS_ORIGIN: z.string().optional().default("http://localhost:3000"),
});

/**
 * Client-safe environment variables schema.
 * Only values prefixed with NEXT_PUBLIC_ that are safe to expose publicly.
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("Valid NEXT_PUBLIC_SUPABASE_URL is required").default("https://placeholder.supabase.co"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "Valid NEXT_PUBLIC_SUPABASE_ANON_KEY is required").default("placeholder-anon-key"),
  NEXT_PUBLIC_PORTFOLIO_URL: z.string().url("Valid NEXT_PUBLIC_PORTFOLIO_URL is required").optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

/**
 * Client environment parser.
 */
export const clientEnv: ClientEnv = clientEnvSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_PORTFOLIO_URL: process.env.NEXT_PUBLIC_PORTFOLIO_URL,
});

/**
 * Retrieve validated server environment variables.
 * Enforces server boundary: throws immediately if accessed from the browser.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: Server environment variables and secrets cannot be accessed on the client."
    );
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors;
    console.error("CRITICAL: Invalid server environment configuration:", issues);
    throw new Error(`Server environment configuration error: ${JSON.stringify(issues)}`);
  }

  return parsed.data;
}

/**
 * Startup validator to check readiness without leaking secrets.
 */
export function validateEnvironment(): {
  isSupabaseConfigured: boolean;
  isGoogleDriveConfigured: boolean;
  environment: string;
} {
  const env = getServerEnv();
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    env.SUPABASE_SERVICE_ROLE_KEY
  );

  const googleClientId = env.GOOGLE_CLIENT_ID || env.GOOGLE_DRIVE_CLIENT_ID;
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET || env.GOOGLE_DRIVE_CLIENT_SECRET;
  const hasGoogle = Boolean(googleClientId && googleClientSecret);

  return {
    isSupabaseConfigured: hasSupabase,
    isGoogleDriveConfigured: hasGoogle,
    environment: env.NODE_ENV,
  };
}
