/**
 * Centralized CORS configuration for cross-origin requests from the Portfolio (http://localhost:3000).
 */
export function getCorsHeaders(_requestOrigin?: string | null): Record<string, string> {
  const configuredOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";

  return {
    "Access-Control-Allow-Origin": configuredOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}
