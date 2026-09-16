"use client";

import React, { useState, useRef } from "react";
import { PLATFORMS_CONFIG, PlatformKey } from "@/lib/platforms";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/utils/formatters";
import {
  uploadVideoDirectlyToImageKit,
  validateVideoFile,
  MAX_VIDEO_SIZE_MB,
  UploadProgressInfo,
} from "@/lib/imagekit/client";
import {
  Video,
  Globe,
  Check,
  Plus,
  ExternalLink,
  Upload,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileVideo,
} from "lucide-react";
import {
  YoutubeIcon,
  InstagramIcon,
  TikTokIcon,
  FacebookIcon,
  LinkedinIcon,
} from "@/components/ui/platform-icons";

interface PlatformPublishingPanelProps {
  values: {
    video_url: string;
    drive_file_id?: string | null;
    youtube_url?: string | null;
    instagram_url?: string | null;
    tiktok_url?: string | null;
    facebook_url?: string | null;
    linkedin_url?: string | null;
    other_platform_url?: string | null;
  };
  onChange: (key: string, value: string) => void;
  onVideoUploaded?: (result: { url: string; file: File; name: string }) => void;
  isUploadingVideo?: boolean;
  setIsUploadingVideo?: (uploading: boolean) => void;
  projectSlug?: string;
  projectTitle?: string;
  errors?: Record<string, string[]>;
}

export function PlatformPublishingPanel({
  values,
  onChange,
  onVideoUploaded,
  isUploadingVideo: externalIsUploading,
  setIsUploadingVideo: externalSetIsUploading,
  projectSlug,
  projectTitle,
  errors,
}: PlatformPublishingPanelProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformKey | null>("imagekit");

  // Local upload state
  const [localUploading, setLocalUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo>({
    percent: 0,
    stage: "preparing",
    statusText: "",
  });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<{ name: string; size: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = externalIsUploading ?? localUploading;
  const setUploading = (val: boolean) => {
    setLocalUploading(val);
    externalSetIsUploading?.(val);
  };

  const getPlatformIcon = (key: PlatformKey) => {
    switch (key) {
      case "imagekit":
        return <Video className="h-4 w-4" />;
      case "youtube":
        return <YoutubeIcon className="h-4 w-4" />;
      case "instagram":
        return <InstagramIcon className="h-4 w-4" />;
      case "tiktok":
        return <TikTokIcon className="h-4 w-4" />;
      case "facebook":
        return <FacebookIcon className="h-4 w-4" />;
      case "linkedin":
        return <LinkedinIcon className="h-4 w-4" />;
      default:
        return <Globe className="h-4 w-4" />;
    }
  };

  const getPlatformValue = (urlKey: string): string => {
    const val = (values as unknown as Record<string, string | null | undefined>)[urlKey];
    return typeof val === "string" ? val : "";
  };

  const isPlatformConnected = (urlKey: string): boolean => {
    const val = getPlatformValue(urlKey);
    return Boolean(val && val.trim().length > 0);
  };

  const activeConfig = PLATFORMS_CONFIG.find((p) => p.key === selectedPlatform);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    // 1. Client-side file validation
    const validation = validateVideoFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || "Please select a video file.");
      return;
    }

    setUploadError(null);
    setSelectedFileMeta({ name: file.name, size: file.size });
    setUploading(true);
    setUploadProgress({
      percent: 0,
      stage: "preparing",
      statusText: "Preparing upload...",
    });

    try {
      // 2. Direct browser-to-ImageKit upload (bypassing Next.js API server)
      const result = await uploadVideoDirectlyToImageKit(file, {
        slug: projectSlug,
        title: projectTitle,
        onProgress: (info) => {
          setUploadProgress(info);
        },
      });

      // 3. Populate existing video_url form value
      onChange("video_url", result.url);
      onVideoUploaded?.({
        url: result.url,
        file,
        name: file.name,
      });

      setUploadProgress({
        percent: 100,
        stage: "complete",
        statusText: "Upload complete",
      });
    } catch (err) {
      console.error("Direct ImageKit upload error:", err);
      setUploadError(err instanceof Error ? err.message : "Failed to upload video to ImageKit.");
      setUploadProgress({
        percent: 0,
        stage: "preparing",
        statusText: "",
      });
    } finally {
      setUploading(false);
    }
  };

  const triggerSelectFile = () => {
    if (isUploading) return;
    setUploadError(null);
    fileInputRef.current?.click();
  };

  // Helper to format shortened readable URL
  const formatShortUrl = (url: string) => {
    try {
      const parsed = new URL(url);
      const parts = parsed.pathname.split("/").filter(Boolean);
      const lastPart = parts[parts.length - 1] || "";
      return `${parsed.host}/.../${lastPart}`;
    } catch {
      return url.length > 40 ? `${url.slice(0, 37)}...` : url;
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-4">
      {/* Hidden file input for direct video upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.webm,.mov,.m4v,.mkv"
        className="hidden"
        disabled={isUploading}
        onChange={handleFileChange}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Video Source & Multi-Platform Publishing
          </h4>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            ImageKit master video storage & published social destinations
          </p>
        </div>

        {selectedPlatform && (
          <button
            type="button"
            onClick={() => setSelectedPlatform(null)}
            className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1"
          >
            <span>Close editor</span>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Compact Platform Buttons/Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
        {PLATFORMS_CONFIG.map((platform) => {
          const isConnected = isPlatformConnected(platform.urlKey);
          const isSelected = selectedPlatform === platform.key;

          return (
            <button
              key={platform.key}
              type="button"
              onClick={() =>
                setSelectedPlatform(isSelected ? null : platform.key)
              }
              className={`flex flex-col items-center justify-center p-2.5 rounded-lg border transition-all text-center select-none group relative ${
                isSelected
                  ? "border-violet-500 bg-violet-600/15 text-white shadow-md shadow-violet-500/10"
                  : isConnected
                  ? "border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:border-zinc-600"
                  : "border-zinc-800/70 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300"
              }`}
            >
              {/* Connected Indicator Dot */}
              <span
                className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
                  isConnected ? "bg-emerald-400" : "bg-zinc-700"
                }`}
              />

              <div
                className={`p-1.5 rounded-md mb-1.5 transition-transform group-hover:scale-105 ${
                  isSelected ? "text-violet-400" : platform.colorClasses.text
                }`}
              >
                {getPlatformIcon(platform.key)}
              </div>

              <span className="text-xs font-medium leading-none truncate max-w-full">
                {platform.name}
              </span>

              <span className="text-[10px] text-zinc-500 mt-1 flex items-center gap-0.5">
                {isConnected ? (
                  <span className="text-emerald-400 font-medium flex items-center gap-0.5">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                    Linked
                  </span>
                ) : (
                  <span className="text-zinc-500 flex items-center gap-0.5">
                    <Plus className="h-2.5 w-2.5" />
                    Add
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Progressive Disclosure: Platform configuration panel */}
      {activeConfig && (
        <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/80 space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={activeConfig.colorClasses.text}>
                {getPlatformIcon(activeConfig.key)}
              </span>
              <span className="text-xs font-semibold text-zinc-200">
                {activeConfig.name}{" "}
                {activeConfig.category === "storage" ? "(Master Video Source)" : "Published Link"}
              </span>
            </div>
          </div>

          {/* MASTER STORAGE: DIRECT IMAGEKIT VIDEO UPLOAD (Replaces manual URL paste field) */}
          {activeConfig.key === "imagekit" ? (
            <div className="space-y-3">
              {/* State 1: Upload in Progress */}
              {isUploading ? (
                <div className="p-4 rounded-lg border border-sky-800/60 bg-sky-950/30 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-sky-200 font-medium">
                      <RefreshCw className="h-4 w-4 animate-spin text-sky-400" />
                      <span className="truncate max-w-[260px]">
                        {selectedFileMeta?.name || "Uploading video..."}
                      </span>
                      {selectedFileMeta?.size ? (
                        <span className="text-zinc-400 text-[11px]">
                          ({formatBytes(selectedFileMeta.size)})
                        </span>
                      ) : null}
                    </div>
                    <span className="font-mono text-sky-300 font-semibold">
                      {uploadProgress.percent}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-zinc-800/80 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-sky-500 to-indigo-500 h-full transition-all duration-200 rounded-full"
                      style={{ width: `${uploadProgress.percent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{uploadProgress.statusText || "Uploading to ImageKit directly from browser..."}</span>
                    <span className="text-zinc-500">Please wait</span>
                  </div>
                </div>
              ) : values.video_url ? (
                /* State 2: Video Linked / Upload Success */
                <div className="p-3.5 rounded-lg border border-emerald-800/60 bg-emerald-950/20 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-md bg-emerald-900/40 border border-emerald-700/60 flex items-center justify-center shrink-0 text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-100 truncate max-w-[280px]">
                            {selectedFileMeta?.name || values.video_url.split("/").pop() || "Uploaded Video"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-1.5 py-0.2 rounded">
                            Upload complete
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5" title={values.video_url}>
                          {formatShortUrl(values.video_url)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <a
                        href={values.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-700 px-2.5 py-1.5 rounded-md border border-zinc-700 transition-colors"
                        title="Preview video directly in new tab"
                      >
                        <span>Preview</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={triggerSelectFile}
                        className="text-xs gap-1 py-1.5 border-zinc-700 text-zinc-200 hover:text-white"
                      >
                        <Upload className="h-3.5 w-3.5 text-sky-400" />
                        <span>Replace Video</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                /* State 3: Idle / No Video Selected */
                <div
                  onClick={triggerSelectFile}
                  className="group relative flex flex-col items-center justify-center p-6 border-2 border-dashed border-zinc-800 hover:border-sky-500/60 rounded-xl bg-zinc-950/40 hover:bg-zinc-900/40 transition-all cursor-pointer text-center select-none space-y-2.5"
                >
                  <div className="h-10 w-10 rounded-full bg-sky-950/50 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-zinc-200 group-hover:text-sky-300 transition-colors">
                      Select Video to Upload
                    </span>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Uploads directly from your computer to ImageKit CDN (max {MAX_VIDEO_SIZE_MB} MB)
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
                    <span>Supports MP4, WebM, MOV, QuickTime</span>
                  </div>
                </div>
              )}

              {/* Error Notice */}
              {uploadError && (
                <div className="flex items-start gap-2 p-3 rounded-lg border border-red-900/60 bg-red-950/40 text-red-300 text-xs animate-in fade-in duration-150">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold">Upload Notice: </span>
                    <span>{uploadError}</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={triggerSelectFile}
                    className="text-[11px] py-0.5 px-2 h-auto text-red-300 border-red-800/80 hover:bg-red-900/40 shrink-0"
                  >
                    Retry
                  </Button>
                </div>
              )}

              {errors?.video_url?.[0] && (
                <p className="text-xs text-red-400">{errors.video_url[0]}</p>
              )}

              <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                <span>Direct browser-to-ImageKit upload without routing binary through application server.</span>
                {values.video_url && !isUploading && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("video_url", "");
                      setSelectedFileMeta(null);
                      setUploadError(null);
                    }}
                    className="text-red-400 hover:text-red-300 text-[11px]"
                  >
                    Clear video
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* PUBLISHING DESTINATIONS: REGULAR URL INPUT */
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <Input
                    placeholder={activeConfig.placeholder}
                    value={getPlatformValue(activeConfig.urlKey)}
                    onChange={(e) => onChange(activeConfig.urlKey, e.target.value)}
                    error={errors?.[activeConfig.urlKey]?.[0]}
                    className="bg-zinc-950/80 text-xs"
                  />
                </div>

                {getPlatformValue(activeConfig.urlKey) && (
                  <a
                    href={getPlatformValue(activeConfig.urlKey)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white transition-colors shrink-0"
                    title={`Open on ${activeConfig.name}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>
                  {`Paste the published ${activeConfig.name} post or video link to display on portfolio cards.`}
                </span>
                {getPlatformValue(activeConfig.urlKey) && (
                  <button
                    type="button"
                    onClick={() => onChange(activeConfig.urlKey, "")}
                    className="text-red-400 hover:text-red-300 text-[11px]"
                  >
                    Clear link
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
