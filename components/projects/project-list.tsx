"use client";

import React, { useState, useMemo } from "react";
import { VideoProject } from "@/types";
import { ProjectCard } from "./project-card";
import { Input } from "@/components/ui/input";
import { Search, Film } from "lucide-react";

export interface ProjectListProps {
  initialProjects: VideoProject[];
  onSelectProject?: (project: VideoProject) => void;
  onDeleteProject?: (id: string, title: string) => void;
}

export function ProjectList({
  initialProjects,
  onSelectProject,
  onDeleteProject,
}: ProjectListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    initialProjects.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [initialProjects]);

  const filteredProjects = useMemo(() => {
    return initialProjects.filter((project) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        project.title.toLowerCase().includes(q) ||
        project.slug.toLowerCase().includes(q) ||
        (project.description && project.description.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === "All" || project.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [initialProjects, searchQuery, selectedCategory]);

  return (
    <div className="w-full space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search projects by title, slug, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-zinc-900/90 border-zinc-800"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                  : "bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 border border-zinc-800 hover:border-zinc-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Projects */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onSelect={onSelectProject}
              onDelete={onDeleteProject}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 p-12 text-center bg-zinc-950/40">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-zinc-500 border border-zinc-800">
            <Film className="h-6 w-6 stroke-[1.5]" />
          </div>
          <h4 className="mt-4 text-sm font-semibold text-zinc-300">
            No projects found
          </h4>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            {searchQuery
              ? `No video project matches "${searchQuery}". Try clearing search filters.`
              : "No portfolio projects added yet in this category."}
          </p>
        </div>
      )}
    </div>
  );
}
