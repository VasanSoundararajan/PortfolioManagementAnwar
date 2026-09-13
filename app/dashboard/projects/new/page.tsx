"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CreateProjectInput } from "@/types";
import { ProjectForm } from "@/components/projects/project-form";

export default function NewProjectPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (data: CreateProjectInput) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const resData = await res.json();

      if (!res.ok || !resData.success) {
        return {
          success: false,
          error: resData.error || "Failed to create project in database.",
        };
      }

      // Navigate back to catalog and refresh
      setTimeout(() => {
        router.push("/dashboard/projects");
        router.refresh();
      }, 500);

      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Network error creating project.",
      };
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-2">
      <ProjectForm
        mode="create"
        isSubmitting={isSubmitting}
        onSubmit={handleCreate}
      />
    </div>
  );
}
