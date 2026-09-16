"use client";

import React, { useState } from "react";
import Link from "next/link";
import { VideoProject, CreateProjectInput, CreateProjectInputSchema } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlatformPublishingPanel } from "@/components/projects/platform-publishing-panel";
import { ThumbnailUploadPanel } from "@/components/projects/thumbnail-upload-panel";
import { formatBytes, formatDate } from "@/utils/formatters";
import {
  Film,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Video,
  X,
  Sparkles,
  Crown,
} from "lucide-react";

interface ProjectFormProps {
  initialData?: Partial<VideoProject>;
  onSubmit: (data: CreateProjectInput) => Promise<{ success: boolean; error?: string }>;
  isSubmitting: boolean;
  mode: "create" | "edit";
  onDeleteRequest?: () => void;
}

export function ProjectForm({
  initialData,
  onSubmit,
  isSubmitting,
  mode,
  onDeleteRequest,
}: ProjectFormProps) {
  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    category: initialData?.category || "Commercial",
    video_url: initialData?.video_url || "",
    drive_file_id: initialData?.drive_file_id || "",
    thumbnail_url: initialData?.thumbnail_url || "",
    description: initialData?.description || "",
    sort_order: initialData?.sort_order ?? 0,
    featured: initialData?.featured ?? false,
    published: initialData?.published ?? true,
    is_hero: initialData?.is_hero ?? false,
    instagram_url: initialData?.instagram_url || "",
    youtube_url: initialData?.youtube_url || "",
    tiktok_url: initialData?.tiktok_url || "",
    facebook_url: initialData?.facebook_url || "",
    linkedin_url: initialData?.linkedin_url || "",
    other_platform_url: initialData?.other_platform_url || "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  const handleVideoUploaded = ({ url, name }: { url: string; file: File; name: string }) => {
    const cleanName = name.replace(/\.[^/.]+$/, "");
    const generatedSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    setFormData((prev) => ({
      ...prev,
      title: prev.title || cleanName,
      slug: prev.slug || generatedSlug,
      video_url: url,
    }));

    setFeedback({
      type: "success",
      message: `Video "${name}" uploaded directly to ImageKit successfully!`,
    });
  };

  const handleTitleChange = (val: string) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug:
        mode === "create" &&
        (prev.slug === "" ||
          prev.slug ===
            prev.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, ""))
          ? val
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")
          : prev.slug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setFeedback(null);

    // Validation for Hero selection
    if (formData.is_hero) {
      if (!formData.published) {
        setFeedback({
          type: "error",
          message: "The project must be published before it can be used as the Portfolio Hero.",
        });
        return;
      }
      if (!formData.video_url || !formData.video_url.trim()) {
        setFeedback({
          type: "error",
          message: "A master video is required before this project can be used as the Portfolio Hero.",
        });
        return;
      }
    }

    const payload = {
      title: formData.title,
      slug: formData.slug || undefined,
      category: formData.category,
      video_url: formData.video_url,
      drive_file_id: formData.drive_file_id || null,
      thumbnail_url: formData.thumbnail_url || null,
      description: formData.description || null,
      sort_order: Number(formData.sort_order) || 0,
      featured: formData.featured,
      published: formData.published,
      is_hero: formData.is_hero,
      instagram_url: formData.instagram_url || null,
      youtube_url: formData.youtube_url || null,
      tiktok_url: formData.tiktok_url || null,
      facebook_url: formData.facebook_url || null,
      linkedin_url: formData.linkedin_url || null,
      other_platform_url: formData.other_platform_url || null,
    };

    const validation = CreateProjectInputSchema.safeParse(payload);
    if (!validation.success) {
      setFormErrors(validation.error.flatten().fieldErrors);
      setFeedback({
        type: "error",
        message: "Please correct the highlighted errors before submitting.",
      });
      return;
    }

    const result = await onSubmit(validation.data);
    if (!result.success) {
      setFeedback({
        type: "error",
        message: result.error || "Failed to save project.",
      });
    } else {
      setFeedback({
        type: "success",
        message: mode === "create" ? "Project created successfully!" : "Project updated successfully!",
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top action header */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects Catalog
        </Link>

        <div className="flex items-center gap-3">
          {mode === "edit" && onDeleteRequest && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={onDeleteRequest}
              className="text-xs"
            >
              Delete Reel
            </Button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 p-4 rounded-xl border text-xs font-medium ${
            feedback.type === "success"
              ? "bg-emerald-950/60 border-emerald-800/80 text-emerald-300"
              : "bg-red-950/60 border-red-800/80 text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Project Form Container */}
      <Card className="border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>
                {mode === "create" ? "Create New Video Project" : "Edit Video Project"}
              </CardTitle>
              <CardDescription>
                Configure metadata, stream URL, aspect ratio, and visibility settings
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Primary Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Project Title"
                required
                placeholder="e.g. Apex Velocity Commercial"
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                error={formErrors.title?.[0]}
                hint="Used for showcase display and auto-slug generation"
              />

              <Input
                label="URL Slug"
                placeholder="e.g. apex-velocity-commercial"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                error={formErrors.slug?.[0]}
                hint="Unique URL path identifier (auto-generates if left blank)"
              />
            </div>

            {/* Category and Sort Order */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Category <span className="text-red-400">*</span>
                </label>
                <select
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-3.5 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <option value="Commercial">Commercial</option>
                  <option value="Music Video">Music Video</option>
                  <option value="Narrative / Film">Narrative / Film</option>
                  <option value="Documentary">Documentary</option>
                  <option value="Social / Reels">Social / Reels</option>
                  <option value="Motion Graphics / VFX">Motion Graphics / VFX</option>
                  <option value="Corporate">Corporate</option>
                </select>
                {formErrors.category?.[0] && (
                  <p className="text-xs text-red-400">{formErrors.category[0]}</p>
                )}
              </div>

              <Input
                label="Sort Order"
                type="number"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
                hint="Lower numbers appear first in the portfolio catalog"
              />
            </div>

            {/* Video Source & Multi-Platform Publishing Panel */}
            <div className="pt-2 border-t border-zinc-800/60">
              <PlatformPublishingPanel
                values={{
                  video_url: formData.video_url,
                  drive_file_id: formData.drive_file_id,
                  youtube_url: formData.youtube_url,
                  instagram_url: formData.instagram_url,
                  tiktok_url: formData.tiktok_url,
                  facebook_url: formData.facebook_url,
                  linkedin_url: formData.linkedin_url,
                  other_platform_url: formData.other_platform_url,
                }}
                onChange={(key, val) =>
                  setFormData((prev) => ({ ...prev, [key]: val }))
                }
                onVideoUploaded={handleVideoUploaded}
                isUploadingVideo={isUploadingVideo}
                setIsUploadingVideo={setIsUploadingVideo}
                projectSlug={formData.slug}
                projectTitle={formData.title}
                errors={formErrors}
              />
            </div>

            {/* Poster Thumbnail Details */}
            <div className="pt-2 border-t border-zinc-800/60">
              <ThumbnailUploadPanel
                value={formData.thumbnail_url}
                onChange={(url) => setFormData((prev) => ({ ...prev, thumbnail_url: url }))}
                isUploadingThumbnail={isUploadingThumbnail}
                setIsUploadingThumbnail={setIsUploadingThumbnail}
                projectSlug={formData.slug}
                projectTitle={formData.title}
                error={formErrors.thumbnail_url?.[0]}
              />
            </div>

            {/* Synopsis / Description */}
            <div className="space-y-1.5 pt-2 border-t border-zinc-800/60">
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Description & Credits (optional)
              </label>
              <textarea
                className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none leading-relaxed"
                rows={4}
                placeholder="Director notes, equipment used (e.g. RED V-Raptor, Cooke Anamorphics), color grading suite, client details..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Toggles & Submit Action */}
            <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t border-zinc-800/80">
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300 select-none">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="rounded border-zinc-700 bg-zinc-800 text-indigo-600 focus:ring-0"
                  />
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    Featured Reel
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300 select-none">
                  <input
                    type="checkbox"
                    checked={formData.published}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setFormData((prev) => ({
                        ...prev,
                        published: val,
                        is_hero: val ? prev.is_hero : false,
                      }));
                    }}
                    className="rounded border-zinc-700 bg-zinc-800 text-indigo-600 focus:ring-0"
                  />
                  <span>Published (Publicly Visible)</span>
                </label>

                <div className="flex flex-col gap-0.5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-200 select-none font-medium">
                    <input
                      type="checkbox"
                      checked={formData.is_hero}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        if (checked) {
                          if (!formData.published) {
                            setFeedback({
                              type: "error",
                              message: "The project must be published before it can be used as the Portfolio Hero.",
                            });
                            return;
                          }
                          if (!formData.video_url || !formData.video_url.trim()) {
                            setFeedback({
                              type: "error",
                              message: "A master video is required before this project can be used as the Portfolio Hero.",
                            });
                            return;
                          }
                        }
                        setFormData((prev) => ({ ...prev, is_hero: checked }));
                      }}
                      className="rounded border-amber-600/70 bg-zinc-800 text-amber-500 focus:ring-0"
                    />
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <Crown className="h-3.5 w-3.5 text-amber-400" />
                      Use as Portfolio Hero
                    </span>
                  </label>
                  <span className="text-[10px] text-zinc-500 ml-5">
                    Display this project's video in the main portfolio hero section (only 1 active hero allowed)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Link href="/dashboard/projects">
                  <Button type="button" variant="outline" size="md">
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  disabled={isSubmitting || isUploadingVideo || isUploadingThumbnail}
                >
                  {mode === "create" ? "Publish Project" : "Save Changes"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
