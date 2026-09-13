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
});

export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;
