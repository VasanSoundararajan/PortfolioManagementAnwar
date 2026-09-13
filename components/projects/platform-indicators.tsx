"use client";

import React from "react";
import { VideoProject } from "@/types";
import { PLATFORMS_CONFIG } from "@/lib/platforms";
import { ExternalLink, Check } from "lucide-react";

interface PlatformIndicatorsProps {
  project: VideoProject;
  maxVisible?: number;
}

export function PlatformIndicators({
  project,
  maxVisible = 5,
}: PlatformIndicatorsProps) {
  // Collect all platforms and whether they are active
  const platformStatuses = PLATFORMS_CONFIG.map((platform) => {
    let url: string | null | undefined = null;

    if (platform.key === "google_drive") {
      url = project.video_url;
    } else {
      url = (project as unknown as Record<string, string | null | undefined>)[platform.urlKey];
    }

    const isConnected = Boolean(url && url.trim().length > 0);
    return {
      ...platform,
      url: url || "",
      isConnected,
    };
  });

  const connectedPlatforms = platformStatuses.filter((p) => p.isConnected);

  if (connectedPlatforms.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-mono">
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
        <span>No external links</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {connectedPlatforms.slice(0, maxVisible).map((p) => (
        <a
          key={p.key}
          href={p.url}
          target="_blank"
          rel="noopener noreferrer"
          title={`Open on ${p.name}`}
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition-all hover:scale-105 hover:brightness-110 ${p.colorClasses.badge}`}
        >
          <span>{p.badgeLabel}</span>
          <Check className="h-2.5 w-2.5 stroke-[2.5]" />
          <ExternalLink className="h-2.5 w-2.5 opacity-60" />
        </a>
      ))}

      {connectedPlatforms.length > maxVisible && (
        <span className="text-[10px] text-zinc-500 bg-zinc-800/80 px-1.5 py-0.5 rounded">
          +{connectedPlatforms.length - maxVisible} more
        </span>
      )}
    </div>
  );
}
