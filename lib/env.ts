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

  // ImageKit Credentials (Server-side external credentials)
  // Never expose IMAGEKIT_PRIVATE_KEY to the browser!
  IMAGEKIT_PUBLIC_KEY: z.string().optional(),
  IMAGEKIT_PRIVATE_KEY: z.string().optional(),
  IMAGEKIT_URL_ENDPOINT: z.string().url("Valid IMAGEKIT_URL_ENDPOINT is required").optional().or(z.literal("")),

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
  NEXT_PUBLIC_PORTFOLIO_URL: z.string().url("Valid NEXT_PUBLIC_PORTFOLIO_URL is required").optional().or(z.literal("")),
  NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY: z.string().optional(),
  NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT: z.string().url("Valid NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT is required").optional().or(z.literal("")),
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
  NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY,
  NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT,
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
  isImageKitConfigured: boolean;
  environment: string;
} {
  const env = getServerEnv();
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    env.SUPABASE_SERVICE_ROLE_KEY
  );

  const hasImageKit = Boolean(
    (env.IMAGEKIT_PUBLIC_KEY || process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY) &&
    env.IMAGEKIT_PRIVATE_KEY &&
    (env.IMAGEKIT_URL_ENDPOINT || process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT)
  );

  return {
    isSupabaseConfigured: hasSupabase,
    isImageKitConfigured: hasImageKit,
    environment: env.NODE_ENV,
  };
}
