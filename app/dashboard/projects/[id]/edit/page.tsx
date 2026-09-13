"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { VideoProject, CreateProjectInput } from "@/types";
import { ProjectForm } from "@/components/projects/project-form";
import { DeleteProjectModal } from "@/components/projects/delete-project-modal";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Film } from "lucide-react";

export default function EditProjectPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<VideoProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Deletion modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProject() {
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
          if (isMounted) setFetchError(data.error || "Failed to load project.");
          return;
        }

        if (isMounted) {
          setProject(data.project);
        }
      } catch (err) {
        if (isMounted) {
          setFetchError(err instanceof Error ? err.message : "Error fetching project details.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (projectId) {
      loadProject();
    }

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  const handleUpdate = async (data: Partial<CreateProjectInput>) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const resData = await res.json();

      if (!res.ok || !resData.success) {
        return {
          success: false,
          error: resData.error || "Failed to update project in database.",
        };
      }

      setProject(resData.project);
      router.refresh();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Network error updating project.",
      };
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      const resData = await res.json();

      if (!res.ok || !resData.success) {
        alert(resData.error || "Failed to delete project.");
        setIsDeleting(false);
        return;
      }

      setIsDeleteModalOpen(false);
      router.push("/dashboard/projects");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete project.");
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-zinc-500 space-y-3">
        <div className="inline-block animate-spin h-6 w-6 border-2 border-violet-500 border-t-transparent rounded-full" />
        <p>Loading project details...</p>
      </div>
    );
  }

  if (fetchError || !project) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-950/80 text-red-400 border border-red-800 mx-auto">
          <Film className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-white">Project Not Found</h3>
        <p className="text-xs text-zinc-400">{fetchError || "The requested project does not exist."}</p>
        <Link href="/dashboard/projects">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="py-2">
      <ProjectForm
        mode="edit"
        initialData={project}
        isSubmitting={isSubmitting}
        onSubmit={handleUpdate}
        onDeleteRequest={() => setIsDeleteModalOpen(true)}
      />

      <DeleteProjectModal
        isOpen={isDeleteModalOpen}
        projectTitle={project.title}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
}
