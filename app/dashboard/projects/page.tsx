"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { VideoProject } from "@/types";
import { ProjectList } from "@/components/projects/project-list";
import { DeleteProjectModal } from "@/components/projects/delete-project-modal";
import { Button } from "@/components/ui/button";
import { LivePreviewButton } from "@/components/ui/live-preview-button";
import { Plus, CheckCircle2, AlertCircle } from "lucide-react";

export default function ProjectsDashboardPage() {
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [loading, setLoading] = useState(true);

  // Deletion modal state
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      try {
        const res = await fetch("/api/projects");
        const data = await res.json();
        if (data.success && isMounted) {
          setProjects(data.projects);
        }
      } catch (err) {
        console.error("Failed to load projects", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDeleteRequest = (id: string, title: string) => {
    setDeleteTarget({ id, title });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to delete project.",
        });
        setIsDeleting(false);
        return;
      }

      // Remove from state immediately
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setFeedback({
        type: "success",
        message: `Project "${deleteTarget.title}" was deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Error deleting project.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Video Catalog & Reels</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Create, edit, manage, and delete video portfolio projects stored in Supabase PostgreSQL.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LivePreviewButton />
          <Link href="/dashboard/projects/new">
            <Button variant="primary" className="gap-2 shrink-0 self-start sm:self-auto">
              <Plus className="h-4 w-4" />
              <span>Create Project</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-2.5 p-4 rounded-xl border text-xs font-medium animate-in fade-in duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-950/60 border-emerald-800/80 text-emerald-300"
              : "bg-red-950/60 border-red-800/80 text-red-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-zinc-400 hover:text-white"
          >
            &times;
          </button>
        </div>
      )}

      {/* Projects Grid with search, edit link, and delete confirmation */}
      {loading ? (
        <div className="py-24 text-center text-xs text-zinc-500 space-y-3">
          <div className="inline-block animate-spin h-6 w-6 border-2 border-violet-500 border-t-transparent rounded-full" />
          <p>Loading catalog...</p>
        </div>
      ) : (
        <ProjectList
          initialProjects={projects}
          onDeleteProject={handleDeleteRequest}
        />
      )}

      {/* Delete Confirmation Modal */}
      <DeleteProjectModal
        isOpen={Boolean(deleteTarget)}
        projectTitle={deleteTarget?.title || ""}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
