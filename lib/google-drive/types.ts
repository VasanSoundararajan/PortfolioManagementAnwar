export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  webViewLink?: string;
  webContentLink?: string;
  thumbnailLink?: string;
  previewUrl?: string;
  createdTime?: string;
}

export interface GoogleDriveFolder {
  id: string;
  name: string;
  createdTime?: string;
}

export interface GoogleDriveBrowseResult {
  currentFolderId: string;
  currentFolderName?: string;
  parentFolderId?: string;
  folders: GoogleDriveFolder[];
  videos: GoogleDriveFile[];
}

export interface GoogleDriveOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  refreshToken?: string;
  portfolioFolderId: string;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
}
