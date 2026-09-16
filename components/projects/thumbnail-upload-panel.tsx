"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/utils/formatters";
import {
  uploadThumbnailDirectlyToImageKit,
  validateThumbnailFile,
  MAX_THUMBNAIL_SIZE_MB,
  UploadProgressInfo,
} from "@/lib/imagekit/client";
import {
  ImageIcon,
  Upload,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Trash2,
  Edit3,
} from "lucide-react";

interface ThumbnailUploadPanelProps {
  value?: string | null;
  onChange: (url: string) => void;
  isUploadingThumbnail?: boolean;
  setIsUploadingThumbnail?: (uploading: boolean) => void;
  projectSlug?: string;
  projectTitle?: string;
  error?: string;
}

export function ThumbnailUploadPanel({
  value,
  onChange,
  isUploadingThumbnail: externalIsUploading,
  setIsUploadingThumbnail: externalSetIsUploading,
  projectSlug,
  projectTitle,
  error,
}: ThumbnailUploadPanelProps) {
  const [localUploading, setLocalUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressInfo>({
    percent: 0,
    stage: "preparing",
    statusText: "",
  });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [isManualMode, setIsManualMode] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = externalIsUploading ?? localUploading;
  const setUploading = (val: boolean) => {
    setLocalUploading(val);
    externalSetIsUploading?.(val);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    // 1. Client-side file validation (JPG, PNG, WebP <= 5 MB)
    const validation = validateThumbnailFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || "Please select a JPG, PNG, or WebP image.");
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
      const result = await uploadThumbnailDirectlyToImageKit(file, {
        slug: projectSlug,
        title: projectTitle,
        onProgress: (info) => {
          setUploadProgress(info);
        },
      });

      // 3. Populate existing thumbnail_url form value
      onChange(result.url);

      setUploadProgress({
        percent: 100,
        stage: "complete",
        statusText: "Upload complete",
      });
    } catch (err) {
      console.error("Direct ImageKit thumbnail upload error:", err);
      setUploadError(err instanceof Error ? err.message : "Failed to upload thumbnail to ImageKit.");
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

  const handleRemoveThumbnail = () => {
    onChange("");
    setSelectedFileMeta(null);
    setUploadError(null);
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

  const hasValue = Boolean(value && value.trim().length > 0);

  return (
    <div className="space-y-2">
      {/* Hidden file input for direct thumbnail upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        disabled={isUploading}
        onChange={handleFileChange}
      />

      {/* Header with Title & Manual URL Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Poster Thumbnail (Optional)
          </label>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Direct ImageKit upload for custom showcase poster card
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsManualMode(!isManualMode)}
          className="text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors flex items-center gap-1"
        >
          <Edit3 className="h-3 w-3" />
          <span>{isManualMode ? "Use file upload" : "Paste URL manually"}</span>
        </button>
      </div>

      {/* Manual URL Input Mode */}
      {isManualMode ? (
        <div className="space-y-2">
          <input
            type="text"
            placeholder="https://ik.imagekit.io/... or image URL (optional)"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          <p className="text-[11px] text-zinc-500">
            You can paste an ImageKit or external image URL directly, or switch back to file upload.
          </p>
        </div>
      ) : (
        /* Direct Upload Container */
        <div className="space-y-3">
          {/* State 1: Upload in Progress */}
          {isUploading ? (
            <div className="p-4 rounded-lg border border-indigo-800/60 bg-indigo-950/30 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-indigo-200 font-medium">
                  <RefreshCw className="h-4 w-4 animate-spin text-indigo-400" />
                  <span className="truncate max-w-[260px]">
                    {selectedFileMeta?.name || "Uploading thumbnail..."}
                  </span>
                  {selectedFileMeta?.size ? (
                    <span className="text-zinc-400 text-[11px]">
                      ({formatBytes(selectedFileMeta.size)})
                    </span>
                  ) : null}
                </div>
                <span className="font-mono text-indigo-300 font-semibold">
                  {uploadProgress.percent}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-zinc-800/80 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full transition-all duration-200 rounded-full"
                  style={{ width: `${uploadProgress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>{uploadProgress.statusText || "Uploading to ImageKit directly from browser..."}</span>
                <span className="text-zinc-500">Please wait</span>
              </div>
            </div>
          ) : hasValue ? (
            /* State 2: Thumbnail Linked / Upload Success with Image Preview */
            <div className="p-3.5 rounded-lg border border-emerald-800/60 bg-emerald-950/20 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Thumbnail Image Preview */}
                  <div className="relative h-14 w-20 sm:h-16 sm:w-24 rounded-md overflow-hidden bg-zinc-900 border border-zinc-700/80 shrink-0 shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={value!}
                      alt="Project poster thumbnail"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        // Fallback on broken image link
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-100 truncate max-w-[240px]">
                        {selectedFileMeta?.name || value!.split("/").pop() || "Thumbnail Image"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-1.5 py-0.2 rounded">
                        <CheckCircle2 className="h-3 w-3" />
                        Uploaded
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5" title={value!}>
                      {formatShortUrl(value!)}
                    </p>
                    {selectedFileMeta?.size ? (
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        Size: {formatBytes(selectedFileMeta.size)}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <a
                    href={value!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-700 px-2.5 py-1.5 rounded-md border border-zinc-700 transition-colors"
                    title="Open image in new tab"
                  >
                    <span>View</span>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={triggerSelectFile}
                    className="text-xs gap-1 py-1.5 border-zinc-700 text-zinc-200 hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Replace</span>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveThumbnail}
                    className="text-xs gap-1 py-1.5 text-zinc-400 hover:text-red-400 hover:bg-red-950/30"
                    title="Remove thumbnail"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* State 3: Idle / No Thumbnail Selected (Optional dropzone) */
            <div
              onClick={triggerSelectFile}
              className="group relative flex flex-col items-center justify-center p-5 border-2 border-dashed border-zinc-800 hover:border-indigo-500/60 rounded-xl bg-zinc-950/40 hover:bg-zinc-900/40 transition-all cursor-pointer text-center select-none space-y-2"
            >
              <div className="h-9 w-9 rounded-full bg-indigo-950/50 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform">
                <ImageIcon className="h-4 w-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-zinc-200 group-hover:text-indigo-300 transition-colors">
                  Select Poster Image (Optional)
                </span>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Uploads directly to ImageKit CDN (max {MAX_THUMBNAIL_SIZE_MB} MB)
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
                <span>Supports JPG, PNG, WebP</span>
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
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
