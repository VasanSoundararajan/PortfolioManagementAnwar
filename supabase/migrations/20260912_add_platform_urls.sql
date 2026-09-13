-- ==============================================================================
-- Supabase Migration: Add Multi-Platform Publishing URLs
-- Adds optional columns for publishing destination links
-- ==============================================================================

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS youtube_url TEXT,
  ADD COLUMN IF NOT EXISTS tiktok_url TEXT,
  ADD COLUMN IF NOT EXISTS facebook_url TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS other_platform_url TEXT;
