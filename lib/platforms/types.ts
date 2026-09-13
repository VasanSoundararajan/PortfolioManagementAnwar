export type PlatformKey =
  | "google_drive"
  | "youtube"
  | "instagram"
  | "tiktok"
  | "facebook"
  | "linkedin"
  | "other";

export interface PlatformConfig {
  key: PlatformKey;
  name: string;
  category: "storage" | "publishing";
  urlKey:
    | "video_url"
    | "youtube_url"
    | "instagram_url"
    | "tiktok_url"
    | "facebook_url"
    | "linkedin_url"
    | "other_platform_url";
  placeholder: string;
  badgeLabel: string;
  colorClasses: {
    badge: string;
    border: string;
    text: string;
    activeBg: string;
  };
}
