"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, X } from "lucide-react";

interface DeleteProjectModalProps {
  isOpen: boolean;
  projectTitle: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteProjectModal({
  isOpen,
  projectTitle,
  isDeleting,
  onConfirm,
  onClose,
}: DeleteProjectModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl border border-red-900/60 bg-zinc-900 shadow-2xl p-6 space-y-4">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-950/80 border border-red-800/80 text-red-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Confirm Deletion</h3>
            <p className="text-xs text-zinc-400">This action is permanent and irreversible</p>
          </div>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-white">&quot;{projectTitle}&quot;</span>?
          This reel will be removed from your database catalog and live portfolio.
        </p>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800/80">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isDeleting}
            onClick={onConfirm}
          >
            Delete Project
          </Button>
        </div>
      </div>
    </div>
  );
}
