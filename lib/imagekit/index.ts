import ImageKit from "@imagekit/nodejs";
import { getServerEnv } from "@/lib/env";

/**
 * ImageKit Server Configuration interface.
 * Strictly server-side credentials.
 */
export interface ImageKitConfig {
  publicKey: string;
  privateKey: string;
  urlEndpoint: string;
}

/**
 * ImageKit Client Authentication Parameters interface.
 * Token, expiry timestamp, and signature required for client-side uploads.
 */
export interface ImageKitAuthParameters {
  token: string;
  expire: number;
  signature: string;
}

let imageKitInstance: ImageKit | null = null;

/**
 * Resolve ImageKit credentials from server environment.
 * Enforces server boundary: throws immediately if accessed from the browser.
 */
export function getImageKitConfig(): ImageKitConfig {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: ImageKit configuration and private keys are server-only.");
  }

  const env = getServerEnv();

  const publicKey =
    process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY ||
    env.IMAGEKIT_PUBLIC_KEY ||
    "";
  const privateKey = env.IMAGEKIT_PRIVATE_KEY || "";
  const urlEndpoint =
    process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ||
    env.IMAGEKIT_URL_ENDPOINT ||
    "";

  return {
    publicKey,
    privateKey,
    urlEndpoint,
  };
}

/**
 * Check if the minimum ImageKit credentials exist.
 */
export function isImageKitConfigured(): boolean {
  try {
    const config = getImageKitConfig();
    return Boolean(config.publicKey && config.privateKey && config.urlEndpoint);
  } catch {
    return false;
  }
}

/**
 * Get or initialize a singleton ImageKit SDK client instance.
 * Throws an error if required credentials are not configured.
 */
export function getImageKitClient(): ImageKit {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: ImageKit client can only be instantiated on the server.");
  }

  if (imageKitInstance) {
    return imageKitInstance;
  }

  const config = getImageKitConfig();

  if (!config.publicKey || !config.privateKey || !config.urlEndpoint) {
    throw new Error(
      "ImageKit credentials are not fully configured. Please set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT."
    );
  }

  imageKitInstance = new ImageKit({
    privateKey: config.privateKey,
  });

  return imageKitInstance;
}

/**
 * Generate secure authentication parameters for client-side uploads.
 * Never exposes the private key to the client.
 */
export function getImageKitAuthParameters(
  token?: string,
  expire?: number
): ImageKitAuthParameters {
  const client = getImageKitClient();
  return client.helper.getAuthenticationParameters(token, expire);
}

/**
 * Generate an optimized public ImageKit video poster/thumbnail URL from an ImageKit video URL.
 * ImageKit generates a video poster frame by appending /ik-thumbnail.jpg.
 * Never exposes private credentials.
 */
export function generateVideoThumbnailUrl(videoUrl: string): string {
  if (!videoUrl) return "";
  const [baseUrl] = videoUrl.split("?");
  return `${baseUrl.replace(/\/+$/, "")}/ik-thumbnail.jpg`;
}

export interface UploadVideoParams {
  file: File | Blob | Buffer | string;
  fileName: string;
  folder?: string;
}

/**
 * Server-side video upload to ImageKit.
 * Uploads video to designated folder (/portfolio/videos/) and computes public video & thumbnail URLs.
 */
export async function uploadVideoToImageKit({
  file,
  fileName,
  folder = "/portfolio/videos/",
}: UploadVideoParams) {
  const client = getImageKitClient();

  const cleanFolder = folder.startsWith("/") ? folder : `/${folder}`;
  const finalFolder = cleanFolder.endsWith("/") ? cleanFolder : `${cleanFolder}/`;

  let uploadPayload: string | File = file as unknown as File;
  if (typeof (file as unknown as Blob)?.arrayBuffer === "function") {
    const arrayBuffer = await (file as unknown as Blob).arrayBuffer();
    uploadPayload = Buffer.from(arrayBuffer).toString("base64");
  } else if (Buffer.isBuffer(file)) {
    uploadPayload = file.toString("base64");
  }

  const response = await client.files.upload({
    file: uploadPayload,
    fileName,
    folder: finalFolder,
  });

  const videoUrl = response.url || "";
  const thumbnailUrl = generateVideoThumbnailUrl(videoUrl);

  return {
    fileId: response.fileId,
    name: response.name,
    filePath: response.filePath,
    url: videoUrl,
    thumbnailUrl: response.thumbnailUrl || thumbnailUrl,
    size: response.size,
  };
}

