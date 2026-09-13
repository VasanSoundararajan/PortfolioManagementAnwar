"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { ExternalLink, Eye } from "lucide-react";

interface LivePreviewButtonProps {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  showIcon?: boolean;
}

export function LivePreviewButton({
  variant = "outline",
  size = "sm",
  className = "",
  showIcon = true,
}: LivePreviewButtonProps) {
  const portfolioUrl = process.env.NEXT_PUBLIC_PORTFOLIO_URL;

  const handleClick = (e: React.MouseEvent) => {
    if (!portfolioUrl) {
      e.preventDefault();
      alert(
        "Configuration Notice: NEXT_PUBLIC_PORTFOLIO_URL is not set in your .env.local file.\n\nPlease configure NEXT_PUBLIC_PORTFOLIO_URL to open your live portfolio."
      );
      return;
    }

    window.open(portfolioUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleClick}
      title={
        portfolioUrl
          ? `Open Live Portfolio (${portfolioUrl}) in a new tab`
          : "Configure NEXT_PUBLIC_PORTFOLIO_URL to enable live preview"
      }
      className={`gap-1.5 border-violet-500/30 text-violet-300 hover:text-white hover:bg-violet-600/15 hover:border-violet-400/50 transition-all shadow-sm ${className}`}
    >
      {showIcon && <Eye className="h-3.5 w-3.5 text-violet-400" />}
      <span>Live Preview</span>
      <ExternalLink className="h-3 w-3 opacity-60 ml-0.5" />
    </Button>
  );
}
