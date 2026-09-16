/**
 * Centralized CORS configuration for cross-origin requests between the
 * deployed Portfolio showcase application and the Portfolio Management API.
 */

/**
 * Resolve the list of allowed origins from configuration and environment.
 */
function getAllowedOrigins(): string[] {
  const configured = process.env.CORS_ORIGIN || "http://localhost:3000";
  const origins = configured
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  // In development, ensure local dev servers are permitted
  if (process.env.NODE_ENV !== "production") {
    if (!origins.includes("http://localhost:3000")) origins.push("http://localhost:3000");
    if (!origins.includes("http://localhost:3001")) origins.push("http://localhost:3001");
    if (!origins.includes("http://127.0.0.1:3000")) origins.push("http://127.0.0.1:3000");
  }

  // Include NEXT_PUBLIC_PORTFOLIO_URL origin if defined
  if (process.env.NEXT_PUBLIC_PORTFOLIO_URL) {
    try {
      const portfolioOrigin = new URL(process.env.NEXT_PUBLIC_PORTFOLIO_URL).origin;
      if (!origins.includes(portfolioOrigin)) {
        origins.push(portfolioOrigin);
      }
    } catch {
      // Ignore invalid URL format
    }
  }

  return origins;
}

/**
 * Generate secure CORS headers for an incoming request origin.
 * 
 * Rules:
 * - Never returns wildcard (*) in production when credentials/auth are involved.
 * - Dynamically matches against the configured production portfolio origin.
 * - Supports preflight OPTIONS caching via Access-Control-Max-Age.
 */
export function getCorsHeaders(requestOrigin?: string | null): Record<string, string> {
  const allowedOrigins = getAllowedOrigins();
  const primaryOrigin = allowedOrigins[0] || "http://localhost:3000";

  let originToAllow = primaryOrigin;
  let isMatched = false;

  if (requestOrigin) {
    const cleanOrigin = requestOrigin.trim();
    if (allowedOrigins.includes(cleanOrigin)) {
      originToAllow = cleanOrigin;
      isMatched = true;
    }
  }

  const headers: Record<string, string> = {
    "Access-Control-Allow-Origin": originToAllow,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Max-Age": "86400",
  };

  if (isMatched || process.env.NODE_ENV !== "production") {
    headers["Access-Control-Allow-Credentials"] = "true";
  }

  return headers;
}
