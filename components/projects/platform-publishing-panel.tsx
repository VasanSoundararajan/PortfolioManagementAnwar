"use client";

import React, { useState } from "react";
import { PLATFORMS_CONFIG, PlatformKey } from "@/lib/platforms";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  HardDrive,
  Globe,
  Check,
  Plus,
  ExternalLink,
  X,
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
  onOpenDrivePicker?: () => void;
  errors?: Record<string, string[]>;
}

export function PlatformPublishingPanel({
  values,
  onChange,
  onOpenDrivePicker,
  errors,
}: PlatformPublishingPanelProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformKey | null>("google_drive");

  const getPlatformIcon = (key: PlatformKey) => {
    switch (key) {
      case "google_drive":
        return <HardDrive className="h-4 w-4" />;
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

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Video Source & Multi-Platform Publishing
          </h4>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Google Drive master storage & published social destinations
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

      {/* Progressive Disclosure: Reveal URL field only for selected platform */}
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

            {activeConfig.key === "google_drive" && onOpenDrivePicker && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onOpenDrivePicker}
                className="text-xs gap-1.5 border-amber-500/30 text-amber-300 hover:text-white py-1"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Select from Google Drive</span>
              </Button>
            )}
          </div>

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
              {activeConfig.key === "google_drive"
                ? "Direct preview/stream URL used for the primary embedded player."
                : `Paste the published ${activeConfig.name} post or video link to display on portfolio cards.`}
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
  );
}
