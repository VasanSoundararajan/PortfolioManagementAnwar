import { GoogleDriveOAuthConfig, GoogleTokenResponse } from "./types";

let cachedAccessToken: string | null = null;
let tokenExpiresAt = 0;

/**
 * Resolve Google Drive OAuth credentials from server environment variables.
 * Supports both standard and alias variable names.
 */
export function getOAuthConfig(): GoogleDriveOAuthConfig {
  if (typeof window !== "undefined") {
    throw new Error("Google Drive OAuth configuration is server-only.");
  }

  const clientId =
    process.env.GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_DRIVE_CLIENT_ID ||
    "";

  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.GOOGLE_DRIVE_CLIENT_SECRET ||
    "";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${appUrl.replace(/\/$/, "")}/api/auth/google/callback`;

  const portfolioFolderId =
    process.env.GOOGLE_DRIVE_PORTFOLIO_FOLDER_ID ||
    process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID ||
    "";

  const refreshToken =
    process.env.GOOGLE_REFRESH_TOKEN ||
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN ||
    "";

  return {
    clientId,
    clientSecret,
    redirectUri,
    refreshToken,
    portfolioFolderId,
  };
}

/**
 * Check if the minimum Google OAuth credentials exist.
 */
export function isGoogleDriveConfigured(): boolean {
  const config = getOAuthConfig();
  return Boolean(config.clientId && config.clientSecret);
}

/**
 * Generate Google OAuth 2.0 Consent URL for requesting Drive readonly access.
 */
export function generateGoogleAuthUrl(state?: string): string {
  const config = getOAuthConfig();
  if (!config.clientId) {
    throw new Error("GOOGLE_CLIENT_ID is not configured.");
  }

  const scopes = [
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/drive.metadata.readonly",
  ];

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: scopes.join(" "),
    access_type: "offline",
    prompt: "consent",
  });

  if (state) {
    params.set("state", state);
  }

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange an authorization code from OAuth callback for access & refresh tokens.
 */
export async function exchangeCodeForTokens(code: string): Promise<GoogleTokenResponse> {
  const config = getOAuthConfig();

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Google OAuth code exchange failed: ${errorBody}`);
  }

  const data = (await response.json()) as GoogleTokenResponse;
  if (data.access_token) {
    cachedAccessToken = data.access_token;
    tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  }
  return data;
}

/**
 * Get a valid access token, automatically refreshing using refresh_token if needed.
 */
export async function getValidAccessToken(): Promise<string> {
  // Use cached token if valid for more than 60 seconds
  if (cachedAccessToken && Date.now() < tokenExpiresAt - 60000) {
    return cachedAccessToken;
  }

  const config = getOAuthConfig();
  if (!config.refreshToken || config.refreshToken.startsWith("mock-")) {
    throw new Error(
      "Google Drive refresh token is not configured or is a mock placeholder. Please authenticate or set GOOGLE_DRIVE_REFRESH_TOKEN."
    );
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Google Drive token refresh failed: ${errorBody}`);
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedAccessToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;

  return cachedAccessToken;
}
