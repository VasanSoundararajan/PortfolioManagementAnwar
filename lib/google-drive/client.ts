import { getValidAccessToken } from "./auth";

/**
 * Perform an authenticated request to the Google Drive v3 REST API.
 * Never exposes credentials to client bundles.
 */
export async function driveFetch<T = unknown>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = await getValidAccessToken();
  const url = endpoint.startsWith("https://")
    ? endpoint
    : `https://www.googleapis.com/drive/v3${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const headers = new Headers(options?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = "";
    try {
      const errJson = await response.json();
      errorDetail = errJson.error?.message || JSON.stringify(errJson);
    } catch {
      errorDetail = await response.text();
    }
    throw new Error(`Google Drive API request failed (${response.status}): ${errorDetail}`);
  }

  return (await response.json()) as T;
}
