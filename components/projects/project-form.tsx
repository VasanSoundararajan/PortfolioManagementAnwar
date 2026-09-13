"use client";

import React, { useState } from "react";
import Link from "next/link";
import { VideoProject, CreateProjectInput, CreateProjectInputSchema } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { PlatformPublishingPanel } from "@/components/projects/platform-publishing-panel";
import { formatBytes, formatDate } from "@/utils/formatters";
import {
  Film,
  HardDrive,
  Folder,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Video,
  X,
  Sparkles,
} from "lucide-react";

interface DriveFolderItem {
  id: string;
  name: string;
}

interface DriveVideoItem {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  thumbnailLink?: string;
  previewUrl?: string;
  createdTime?: string;
}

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

  // Google Drive Browser State
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveFolders, setDriveFolders] = useState<DriveFolderItem[]>([]);
  const [driveVideos, setDriveVideos] = useState<DriveVideoItem[]>([]);
  const [folderHistory, setFolderHistory] = useState<{ id: string; name: string }[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>(undefined);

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

  const loadDriveContents = async (folderId?: string) => {
    setDriveLoading(true);
    setDriveError(null);

    try {
      const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
      const res = await fetch(`/api/google-drive/browse${query}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setDriveError(data.error || "Failed to load Google Drive contents.");
        setDriveFolders([]);
        setDriveVideos([]);
        return;
      }

      setDriveFolders(data.data.folders || []);
      setDriveVideos(data.data.videos || []);
      setCurrentFolderId(data.data.currentFolderId);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : "Error querying Google Drive.");
    } finally {
      setDriveLoading(false);
    }
  };

  const handleOpenDrivePicker = () => {
    setIsDrivePickerOpen(true);
    setFolderHistory([{ id: "", name: "Portfolio Root" }]);
    loadDriveContents();
  };

  const handleNavigateIntoFolder = (folder: DriveFolderItem) => {
    setFolderHistory((prev) => [...prev, folder]);
    loadDriveContents(folder.id);
  };

  const handleNavigateUp = () => {
    if (folderHistory.length <= 1) return;
    const newHistory = [...folderHistory];
    newHistory.pop();
    const parent = newHistory[newHistory.length - 1];
    setFolderHistory(newHistory);
    loadDriveContents(parent.id || undefined);
  };

  const handleSelectDriveVideo = (video: DriveVideoItem) => {
    const cleanName = video.name.replace(/\.[^/.]+$/, "");
    const generatedSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    setFormData((prev) => ({
      ...prev,
      title: prev.title || cleanName,
      slug: prev.slug || generatedSlug,
      video_url: video.previewUrl || `https://drive.google.com/file/d/${video.id}/preview`,
      drive_file_id: video.id,
      thumbnail_url: prev.thumbnail_url || video.thumbnailLink || "",
    }));

    setIsDrivePickerOpen(false);
    setFeedback({
      type: "success",
      message: `Selected Google Drive asset: ${video.name}`,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setFeedback(null);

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
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleOpenDrivePicker}
            className="gap-1.5 text-xs text-violet-300 border-violet-500/30 hover:text-white"
          >
            <HardDrive className="h-4 w-4 text-violet-400" />
            <span>Import from Drive</span>
          </Button>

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
                onOpenDrivePicker={handleOpenDrivePicker}
                errors={formErrors}
              />
            </div>

            {/* Poster Thumbnail & Asset Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-zinc-800/60">
              <Input
                label="Thumbnail Image URL (optional)"
                placeholder="https://images.unsplash.com/... or cloud image"
                value={formData.thumbnail_url}
                onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                error={formErrors.thumbnail_url?.[0]}
                hint="Custom poster image displayed on showcase cards"
              />

              <Input
                label="Google Drive File ID (optional)"
                placeholder="e.g. 1rSm6q0hUbLBMaKath0Aplu4LKUdjG2wL"
                value={formData.drive_file_id}
                onChange={(e) => setFormData({ ...formData, drive_file_id: e.target.value })}
                hint="Auto-linked when selecting a file from Google Drive"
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
                    onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                    className="rounded border-zinc-700 bg-zinc-800 text-indigo-600 focus:ring-0"
                  />
                  <span>Published (Publicly Visible)</span>
                </label>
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
                >
                  {mode === "create" ? "Publish Project" : "Save Changes"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Google Drive Portfolio Browser Modal */}
      {isDrivePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-950/40">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
                  <HardDrive className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Google Drive Portfolio Browser</h3>
                  <p className="text-xs text-zinc-400">
                    Browse folders and select video reels (mp4, mov, webm, m4v)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDrivePickerOpen(false)}
                className="text-zinc-400 hover:text-zinc-100 transition-colors p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Breadcrumb Path & Navigation Bar */}
            <div className="px-6 py-3 border-b border-zinc-800/60 bg-zinc-900/90 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                {folderHistory.length > 1 && (
                  <button
                    onClick={handleNavigateUp}
                    className="flex items-center gap-1 text-zinc-400 hover:text-white mr-2"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                )}
                {folderHistory.map((item, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight className="h-3 w-3 text-zinc-600 shrink-0" />}
                    <span
                      className={
                        idx === folderHistory.length - 1
                          ? "text-zinc-100 font-semibold truncate max-w-[160px]"
                          : "text-zinc-500 truncate max-w-[120px]"
                      }
                    >
                      {item.name}
                    </span>
                  </React.Fragment>
                ))}
              </div>

              {currentFolderId && (
                <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                  ID: {currentFolderId.slice(0, 10)}...
                </span>
              )}
            </div>

            {/* Main Content */}
            <div className="flex-1 p-6 overflow-y-auto space-y-6">
              {driveLoading ? (
                <div className="py-16 text-center text-xs text-zinc-500 space-y-2">
                  <div className="inline-block animate-spin h-6 w-6 border-2 border-violet-500 border-t-transparent rounded-full mb-2" />
                  <p>Querying Google Drive Portfolio folder...</p>
                </div>
              ) : driveError ? (
                <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-6 text-center space-y-3">
                  <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
                  <h4 className="text-sm font-semibold text-red-200">Google Drive Connection Notice</h4>
                  <p className="text-xs text-red-300 max-w-md mx-auto leading-relaxed">
                    {driveError}
                  </p>
                  <div className="pt-2">
                    <a
                      href="/api/auth/google"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-lg transition-colors shadow-lg shadow-violet-600/20"
                    >
                      <span>Authorize with Google OAuth</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  {/* Folders Section */}
                  {driveFolders.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <Folder className="h-3.5 w-3.5 text-amber-400" />
                        <span>Folders ({driveFolders.length})</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {driveFolders.map((folder) => (
                          <button
                            key={folder.id}
                            onClick={() => handleNavigateIntoFolder(folder)}
                            className="flex items-center gap-3 p-3 rounded-lg border border-zinc-800/80 bg-zinc-950/50 hover:bg-zinc-800/60 hover:border-zinc-700 transition-all text-left group"
                          >
                            <Folder className="h-5 w-5 text-amber-400 group-hover:scale-105 transition-transform shrink-0" />
                            <span className="text-xs font-medium text-zinc-200 truncate group-hover:text-white">
                              {folder.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Videos Section */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-violet-400" />
                      <span>Video Assets ({driveVideos.length})</span>
                    </h4>

                    {driveVideos.length > 0 ? (
                      <div className="space-y-2.5">
                        {driveVideos.map((video) => (
                          <div
                            key={video.id}
                            className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-950/50 hover:border-zinc-700 transition-all gap-4"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-12 w-20 rounded-lg overflow-hidden bg-zinc-800 shrink-0 flex items-center justify-center">
                                {video.thumbnailLink ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={video.thumbnailLink}
                                    alt={video.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Film className="h-5 w-5 text-zinc-600" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs font-semibold text-zinc-200 truncate" title={video.name}>
                                  {video.name}
                                </h5>
                                <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-0.5">
                                  <span>{video.size ? formatBytes(video.size) : "Video"}</span>
                                  <span>•</span>
                                  <span className="uppercase">{video.mimeType.split("/")[1] || "mp4"}</span>
                                  {video.createdTime && (
                                    <>
                                      <span>•</span>
                                      <span>{formatDate(video.createdTime)}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => handleSelectDriveVideo(video)}
                              className="text-xs gap-1.5 py-1 px-3 shrink-0"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Select Asset</span>
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-950/30">
                        <Video className="h-6 w-6 text-zinc-600 mx-auto" />
                        <p className="mt-2 text-xs text-zinc-400 font-medium">No video files in this folder</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Upload .mp4, .mov, .webm, or .m4v videos to this Google Drive folder.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/60 flex items-center justify-between text-xs text-zinc-500">
              <span>Streams directly from Google Drive CDN</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsDrivePickerOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
