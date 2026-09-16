"use client";

import React, { useState } from "react";
import Link from "next/link";
import { VideoProject } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/utils/formatters";
import { PlatformIndicators } from "./platform-indicators";
import { Play, ExternalLink, Film, Sparkles, Edit, Trash2, Crown } from "lucide-react";

export interface ProjectCardProps {
  project: VideoProject;
  onSelect?: (project: VideoProject) => void;
  onDelete?: (id: string, title: string) => void;
}

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 hover:shadow-2xl hover:shadow-indigo-500/10">
      {/* Video Preview / Thumbnail Area */}
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-950 flex items-center justify-center">
        {isPlaying ? (
          <iframe
            src={project.video_url}
            title={project.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <>
            {project.thumbnail_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={project.thumbnail_url}
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 text-zinc-600">
                <Film className="h-12 w-12 stroke-[1.25] text-zinc-700" />
                <span className="mt-2 text-xs font-medium tracking-wide text-zinc-500">Video Asset</span>
              </div>
            )}

            {/* Play overlay button */}
            <button
              onClick={() => setIsPlaying(true)}
              className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-950/70 border border-zinc-700/80 text-white shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-violet-600 hover:border-violet-500"
              aria-label={`Play ${project.title}`}
            >
              <Play className="h-6 w-6 fill-current translate-x-0.5" />
            </button>
          </>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {project.is_hero && (
            <Badge variant="warning" size="sm" className="gap-1 border-amber-500/50 bg-amber-950/90 text-amber-300 font-semibold shadow-lg shadow-amber-950/50">
              <Crown className="h-3 w-3 text-amber-400 fill-amber-400/20" />
              Hero
            </Badge>
          )}
          <Badge variant={project.published ? "success" : "warning"} size="sm">
            {project.published ? "Published" : "Draft"}
          </Badge>
          {project.featured && (
            <Badge variant="purple" size="sm" className="gap-1">
              <Sparkles className="h-3 w-3" />
              Featured
            </Badge>
          )}
        </div>
      </div>

      {/* Project Meta Info */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
              {project.category}
            </span>
            <h3 className="mt-1 line-clamp-1 text-base font-semibold text-zinc-100 group-hover:text-indigo-300 transition-colors">
              {project.title}
            </h3>
          </div>
        </div>

        {project.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
            {project.description}
          </p>
        )}

        {/* Compact Multi-Platform Destination Indicators */}
        <div className="mt-3.5 pt-3 border-t border-zinc-800/60">
          <PlatformIndicators project={project} />
        </div>

        {/* Date & Slug */}
        <div className="mt-3 flex items-center justify-between text-xs text-zinc-500 font-mono">
          <span>/{project.slug}</span>
          <span>{formatDate(project.created_at || new Date())}</span>
        </div>

        {/* Action Controls */}
        <div className="mt-4 flex items-center gap-2 pt-2 border-t border-zinc-800/40">
          <Link href={`/dashboard/projects/${project.id}/edit`} className="flex-1">
            <Button
              variant="secondary"
              size="sm"
              className="w-full gap-1.5 text-xs"
            >
              <Edit className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
          </Link>

          {onDelete && (
            <button
              onClick={() => onDelete(project.id, project.title)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-red-400 hover:border-red-900/60 transition-colors"
              title="Delete project"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <a
            href={project.video_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
            title="Open primary stream"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
