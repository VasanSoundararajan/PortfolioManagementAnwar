import { driveFetch } from "./client";
import { getOAuthConfig } from "./auth";
import { GoogleDriveFile, GoogleDriveFolder, GoogleDriveBrowseResult } from "./types";

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string | number;
  webViewLink?: string;
  webContentLink?: string;
  thumbnailLink?: string;
  createdTime?: string;
}

interface RawFolderMeta {
  id: string;
  name?: string;
  parents?: string[];
}

/**
 * Get the configured root portfolio folder ID from environment.
 */
export function getRootPortfolioFolderId(): string {
  const config = getOAuthConfig();
  return config.portfolioFolderId;
}

/**
 * Convert any Google Drive video file into a safe metadata structure with
 * direct Google stream/preview URLs, avoiding downloading large video files through the server.
 */
export function formatGoogleDriveVideo(file: RawDriveFile): GoogleDriveFile {
  const id = file.id;
  return {
    id,
    name: file.name,
    mimeType: file.mimeType,
    size: file.size ? Number(file.size) : undefined,
    // Google Drive native embeddable video player URL
    previewUrl: `https://drive.google.com/file/d/${id}/preview`,
    webViewLink: file.webViewLink,
    webContentLink: file.webContentLink,
    thumbnailLink: file.thumbnailLink,
    createdTime: file.createdTime,
  };
}

/**
 * Browse folders inside the specified parent folder (defaults to root Portfolio folder).
 */
export async function listFolders(parentFolderId?: string): Promise<GoogleDriveFolder[]> {
  const folderId = parentFolderId || getRootPortfolioFolderId();

  const queryParts = [
    "trashed = false",
    "mimeType = 'application/vnd.google-apps.folder'",
  ];

  if (folderId) {
    queryParts.push(`'${folderId}' in parents`);
  }

  const q = encodeURIComponent(queryParts.join(" and "));
  const fields = encodeURIComponent("files(id, name, createdTime)");
  const endpoint = `/files?q=${q}&fields=${fields}&orderBy=name&pageSize=100`;

  const data = await driveFetch<{ files: { id: string; name: string; createdTime?: string }[] }>(endpoint);
  return (data.files || []).map((f) => ({
    id: f.id,
    name: f.name,
    createdTime: f.createdTime,
  }));
}

/**
 * Retrieve video files from Google Drive matching mp4, mov, webm, and m4v.
 */
export async function listVideoFiles(folderId?: string): Promise<GoogleDriveFile[]> {
  const targetFolder = folderId || getRootPortfolioFolderId();

  // Supported MIME types and video queries: mp4, mov, webm, m4v
  const videoConditions = [
    "mimeType = 'video/mp4'",
    "mimeType = 'video/quicktime'",
    "mimeType = 'video/webm'",
    "mimeType = 'video/x-m4v'",
    "name contains '.mp4'",
    "name contains '.mov'",
    "name contains '.webm'",
    "name contains '.m4v'",
  ].join(" or ");

  const queryParts = [
    "trashed = false",
    `(${videoConditions})`,
  ];

  if (targetFolder) {
    queryParts.push(`'${targetFolder}' in parents`);
  }

  const q = encodeURIComponent(queryParts.join(" and "));
  const fields = encodeURIComponent(
    "files(id, name, mimeType, size, webViewLink, webContentLink, thumbnailLink, createdTime)"
  );
  const endpoint = `/files?q=${q}&fields=${fields}&orderBy=createdTime desc&pageSize=100`;

  const data = await driveFetch<{ files: RawDriveFile[] }>(endpoint);
  return (data.files || []).map(formatGoogleDriveVideo);
}

/**
 * Browse a directory: returns current folder info, subfolders, and video files.
 */
export async function browsePortfolio(folderId?: string): Promise<GoogleDriveBrowseResult> {
  const activeFolderId = folderId || getRootPortfolioFolderId();

  let currentFolderName = "Portfolio Root";
  let parentFolderId: string | undefined = undefined;

  // Retrieve current folder metadata if a specific folderId is targeted
  if (activeFolderId) {
    try {
      const folderMeta = await driveFetch<RawFolderMeta>(
        `/files/${activeFolderId}?fields=id,name,parents`
      );
      currentFolderName = folderMeta.name || "Folder";
      if (folderMeta.parents && folderMeta.parents.length > 0) {
        parentFolderId = folderMeta.parents[0];
      }
    } catch {
      // If folder cannot be queried individually, continue gracefully
    }
  }

  const [folders, videos] = await Promise.all([
    listFolders(activeFolderId),
    listVideoFiles(activeFolderId),
  ]);

  return {
    currentFolderId: activeFolderId,
    currentFolderName,
    parentFolderId,
    folders,
    videos,
  };
}

/**
 * Retrieve metadata for a single Google Drive file by ID.
 */
export async function getVideoMetadata(fileId: string): Promise<GoogleDriveFile> {
  const fields = encodeURIComponent(
    "id, name, mimeType, size, webViewLink, webContentLink, thumbnailLink, createdTime"
  );
  const data = await driveFetch<RawDriveFile>(`/files/${fileId}?fields=${fields}`);
  return formatGoogleDriveVideo(data);
}
