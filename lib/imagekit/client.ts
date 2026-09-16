import { upload } from "@imagekit/javascript";

/**
 * Configurable maximum video file size limit in megabytes (strictly 100 MB).
 */
export const MAX_VIDEO_SIZE_MB = 100;
export const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

export const ALLOWED_VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "mkv"]);

/**
 * Configurable maximum thumbnail image file size limit in megabytes (strictly 5 MB).
 */
export const MAX_THUMBNAIL_SIZE_MB = 5;
export const MAX_THUMBNAIL_SIZE_BYTES = MAX_THUMBNAIL_SIZE_MB * 1024 * 1024;

export const ALLOWED_THUMBNAIL_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
export const ALLOWED_THUMBNAIL_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export type VideoValidationResult = FileValidationResult;

/**
 * Validate a user-selected video file before initiating upload.
 */
export function validateVideoFile(file: File): VideoValidationResult {
  if (!file) {
    return { valid: false, error: "Please select a video file." };
  }

  // 1. Validate file size (100 MB max)
  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Video file is too large. Maximum allowed size is ${MAX_VIDEO_SIZE_MB} MB.`,
    };
  }

  // 2. Validate MIME type or file extension
  const extension = (file.name.split(".").pop() || "").toLowerCase();
  const isVideoMime = file.type.startsWith("video/");
  const isAllowedExt = ALLOWED_VIDEO_EXTENSIONS.has(extension);

  if (!isVideoMime && !isAllowedExt) {
    return {
      valid: false,
      error: "Please select a video file.",
    };
  }

  return { valid: true };
}

/**
 * Validate a user-selected thumbnail image file before initiating upload.
 */
export function validateThumbnailFile(file: File): FileValidationResult {
  if (!file) {
    return { valid: false, error: "Please select a JPG, PNG, or WebP image." };
  }

  // 1. Validate file size (5 MB max)
  if (file.size > MAX_THUMBNAIL_SIZE_BYTES) {
    return {
      valid: false,
      error: `Thumbnail image is too large. Maximum allowed size is ${MAX_THUMBNAIL_SIZE_MB} MB.`,
    };
  }

  // 2. Validate MIME type and file extension
  const extension = (file.name.split(".").pop() || "").toLowerCase();
  const isImageMime = ALLOWED_THUMBNAIL_MIME_TYPES.has(file.type);
  const isAllowedExt = ALLOWED_THUMBNAIL_EXTENSIONS.has(extension);

  if (!isImageMime && !isAllowedExt) {
    return {
      valid: false,
      error: "Please select a JPG, PNG, or WebP image.",
    };
  }

  return { valid: true };
}

export type UploadStage = "preparing" | "uploading" | "complete";

export interface UploadProgressInfo {
  percent: number;
  stage: UploadStage;
  statusText: string;
}

export interface DirectUploadOptions {
  slug?: string;
  title?: string;
  onProgress?: (info: UploadProgressInfo) => void;
  abortSignal?: AbortSignal;
}

export interface DirectUploadResult {
  url: string;
  fileId: string;
  name: string;
  size: number;
}

interface ImageKitAuthResponse {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  error?: string;
}

/**
 * Helper to fetch temporary upload authentication parameters from backend.
 */
async function fetchAuthParameters(signal?: AbortSignal): Promise<ImageKitAuthResponse> {
  const authRes = await fetch("/api/imagekit/auth", {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!authRes.ok) {
    const errorJson = await authRes.json().catch(() => ({}));
    throw new Error(
      errorJson.error || "Failed to obtain ImageKit upload authorization. Please ensure you are logged in."
    );
  }

  const authData: ImageKitAuthResponse = await authRes.json();
  if (!authData.token || !authData.signature || !authData.expire || !authData.publicKey) {
    throw new Error("Invalid authentication parameters received from server.");
  }

  return authData;
}

/**
 * Uploads a video file directly from the browser to ImageKit (/portfolio/videos).
 */
export async function uploadVideoDirectlyToImageKit(
  file: File,
  options: DirectUploadOptions = {}
): Promise<DirectUploadResult> {
  // 1. Client-Side Validation
  const validation = validateVideoFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || "Please select a video file.");
  }

  // 2. Stage: Preparing upload
  options.onProgress?.({
    percent: 0,
    stage: "preparing",
    statusText: "Preparing upload...",
  });

  // 3. Request temporary authentication parameters
  const authData = await fetchAuthParameters(options.abortSignal);

  // 4. Generate safe filename preserving extension
  const rawFileName = file.name || "video.mp4";
  const extension = rawFileName.split(".").pop()?.toLowerCase() || "mp4";
  const baseSlug = (options.slug || options.title || rawFileName.replace(/\.[^/.]+$/, ""))
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const safeFileName = `${baseSlug || "video"}-${Date.now()}.${extension}`;

  // 5. Stage: Uploading
  options.onProgress?.({
    percent: 1,
    stage: "uploading",
    statusText: "Uploading 1%",
  });

  // 6. Direct browser-to-ImageKit upload via official SDK
  try {
    const response = await upload({
      file,
      fileName: safeFileName,
      token: authData.token,
      signature: authData.signature,
      expire: authData.expire,
      publicKey: authData.publicKey,
      folder: "/portfolio/videos",
      tags: ["portfolio", "project-video"],
      useUniqueFileName: true,
      abortSignal: options.abortSignal,
      onProgress: (event: ProgressEvent) => {
        if (event.lengthComputable && options.onProgress) {
          const rawPercent = Math.round((event.loaded / event.total) * 100);
          const percent = Math.min(99, Math.max(1, rawPercent));
          options.onProgress({
            percent,
            stage: "uploading",
            statusText: `Uploading ${percent}%`,
          });
        }
      },
    });

    const uploadResponse = response as unknown as {
      url?: string;
      fileId?: string;
      name?: string;
      size?: number;
    };

    if (!uploadResponse.url) {
      throw new Error("ImageKit upload did not return a valid video URL.");
    }

    // 7. Stage: Upload complete
    options.onProgress?.({
      percent: 100,
      stage: "complete",
      statusText: "Upload complete",
    });

    return {
      url: uploadResponse.url,
      fileId: uploadResponse.fileId || "",
      name: uploadResponse.name || safeFileName,
      size: uploadResponse.size || file.size,
    };
  } catch (err) {
    console.error("Direct ImageKit video upload failed:", err);
    throw err instanceof Error ? err : new Error("Failed to upload video to ImageKit.");
  }
}

/**
 * Uploads a thumbnail image directly from the browser to ImageKit (/portfolio/thumbnails).
 */
export async function uploadThumbnailDirectlyToImageKit(
  file: File,
  options: DirectUploadOptions = {}
): Promise<DirectUploadResult> {
  // 1. Client-Side Validation (JPG, PNG, WebP <= 5 MB)
  const validation = validateThumbnailFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || "Please select a JPG, PNG, or WebP image.");
  }

  // 2. Stage: Preparing upload
  options.onProgress?.({
    percent: 0,
    stage: "preparing",
    statusText: "Preparing upload...",
  });

  // 3. Request temporary authentication parameters (reuses /api/imagekit/auth)
  const authData = await fetchAuthParameters(options.abortSignal);

  // 4. Generate safe filename preserving extension
  const rawFileName = file.name || "thumbnail.jpg";
  const extension = rawFileName.split(".").pop()?.toLowerCase() || "jpg";
  const baseSlug = (options.slug || options.title || rawFileName.replace(/\.[^/.]+$/, ""))
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const safeFileName = `${baseSlug || "thumb"}-poster-${Date.now()}.${extension}`;

  // 5. Stage: Uploading
  options.onProgress?.({
    percent: 1,
    stage: "uploading",
    statusText: "Uploading 1%",
  });

  // 6. Direct browser-to-ImageKit upload
  try {
    const response = await upload({
      file,
      fileName: safeFileName,
      token: authData.token,
      signature: authData.signature,
      expire: authData.expire,
      publicKey: authData.publicKey,
      folder: "/portfolio/thumbnails",
      tags: ["portfolio", "project-thumbnail"],
      useUniqueFileName: true,
      abortSignal: options.abortSignal,
      onProgress: (event: ProgressEvent) => {
        if (event.lengthComputable && options.onProgress) {
          const rawPercent = Math.round((event.loaded / event.total) * 100);
          const percent = Math.min(99, Math.max(1, rawPercent));
          options.onProgress({
            percent,
            stage: "uploading",
            statusText: `Uploading ${percent}%`,
          });
        }
      },
    });

    const uploadResponse = response as unknown as {
      url?: string;
      fileId?: string;
      name?: string;
      size?: number;
    };

    if (!uploadResponse.url) {
      throw new Error("ImageKit upload did not return a valid thumbnail URL.");
    }

    // 7. Stage: Upload complete
    options.onProgress?.({
      percent: 100,
      stage: "complete",
      statusText: "Upload complete",
    });

    return {
      url: uploadResponse.url,
      fileId: uploadResponse.fileId || "",
      name: uploadResponse.name || safeFileName,
      size: uploadResponse.size || file.size,
    };
  } catch (err) {
    console.error("Direct ImageKit thumbnail upload failed:", err);
    throw err instanceof Error ? err : new Error("Failed to upload thumbnail to ImageKit.");
  }
}
