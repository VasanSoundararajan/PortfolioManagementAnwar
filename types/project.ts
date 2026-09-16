import { z } from "zod";

export const VideoProjectSchema = z.object({
  id: z.string().uuid().or(z.string().min(1)),
  title: z.string().trim().min(1, "Title is required"),
  slug: z.string().trim().min(1, "Slug is required"),
  video_url: z.string().trim().url("A valid video URL is required"),
  drive_file_id: z.string().nullable().optional(),
  thumbnail_url: z.string().trim().url("Valid thumbnail image URL").nullable().optional().or(z.literal("")),
  category: z.string().trim().min(1, "Category is required"),
  description: z.string().nullable().optional().default(""),
  sort_order: z.number().int().default(0),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  is_hero: z.boolean().default(false),
  
  // Multi-Platform Publishing URLs (Optional)
  instagram_url: z.string().trim().url("Valid Instagram URL").nullable().optional().or(z.literal("")),
  youtube_url: z.string().trim().url("Valid YouTube URL").nullable().optional().or(z.literal("")),
  tiktok_url: z.string().trim().url("Valid TikTok URL").nullable().optional().or(z.literal("")),
  facebook_url: z.string().trim().url("Valid Facebook URL").nullable().optional().or(z.literal("")),
  linkedin_url: z.string().trim().url("Valid LinkedIn URL").nullable().optional().or(z.literal("")),
  other_platform_url: z.string().trim().url("Valid URL").nullable().optional().or(z.literal("")),

  created_at: z.string().datetime().or(z.string()).optional(),
  updated_at: z.string().datetime().or(z.string()).optional(),
});

export type VideoProject = z.infer<typeof VideoProjectSchema>;

export const CreateProjectInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  slug: z.string().trim().optional(),
  video_url: z.string().trim().url("A valid video URL is required"),
  drive_file_id: z.string().nullable().optional(),
  thumbnail_url: z.string().trim().url("Valid thumbnail image URL").nullable().optional().or(z.literal("")),
  category: z.string().trim().min(1, "Category is required"),
  description: z.string().nullable().optional().default(""),
  sort_order: z.number().int().default(0),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  is_hero: z.boolean().default(false),

  // Multi-Platform Publishing URLs
  instagram_url: z.string().trim().url("Valid Instagram URL").nullable().optional().or(z.literal("")),
  youtube_url: z.string().trim().url("Valid YouTube URL").nullable().optional().or(z.literal("")),
  tiktok_url: z.string().trim().url("Valid TikTok URL").nullable().optional().or(z.literal("")),
  facebook_url: z.string().trim().url("Valid Facebook URL").nullable().optional().or(z.literal("")),
  linkedin_url: z.string().trim().url("Valid LinkedIn URL").nullable().optional().or(z.literal("")),
  other_platform_url: z.string().trim().url("Valid URL").nullable().optional().or(z.literal("")),
});

export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

export const UpdateProjectInputSchema = CreateProjectInputSchema.partial().extend({
  title: z.string().trim().min(1, "Title cannot be empty").optional(),
  video_url: z.string().trim().url("A valid video URL is required").optional(),
  category: z.string().trim().min(1, "Category cannot be empty").optional(),
  is_hero: z.boolean().optional(),
});

export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;

/**
 * Business rule validator for Portfolio Hero projects:
 * 1. Must be published.
 * 2. Must have a master video URL.
 */
export function validateHeroProject(project: {
  is_hero?: boolean;
  published?: boolean;
  video_url?: string | null;
}): { valid: boolean; error?: string } {
  if (project.is_hero) {
    if (!project.published) {
      return {
        valid: false,
        error: "The project must be published before it can be used as the Portfolio Hero.",
      };
    }
    if (!project.video_url || !project.video_url.trim()) {
      return {
        valid: false,
        error: "A master video is required before this project can be used as the Portfolio Hero.",
      };
    }
  }
  return { valid: true };
}
