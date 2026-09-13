-- ==============================================================================
-- Supabase Database Migration: Video Portfolio Projects
-- Table, Indexes, Updated_at Trigger, and Row Level Security (RLS) Policies
-- ==============================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  video_url TEXT NOT NULL,
  drive_file_id TEXT,
  thumbnail_url TEXT,
  category TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE,
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_published ON projects (published);
CREATE INDEX IF NOT EXISTS idx_projects_category ON projects (category);
CREATE INDEX IF NOT EXISTS idx_projects_featured ON projects (featured);
CREATE INDEX IF NOT EXISTS idx_projects_sort_order ON projects (sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects (slug);

-- 3. Automatic updated_at trigger mechanism
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_projects_updated_at ON projects;
CREATE TRIGGER set_projects_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- 4. Row Level Security (RLS)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Clean up any prior policies
DROP POLICY IF EXISTS "Public can view published projects" ON projects;
DROP POLICY IF EXISTS "Authenticated users can view all projects" ON projects;
DROP POLICY IF EXISTS "Authenticated users can create projects" ON projects;
DROP POLICY IF EXISTS "Authenticated users can update projects" ON projects;
DROP POLICY IF EXISTS "Authenticated users can delete projects" ON projects;

-- Public read access: Anyone (including unauthenticated visitors) can view published projects only
CREATE POLICY "Public can view published projects"
ON projects
FOR SELECT
USING (published = true);

-- Authenticated full read access: Studio admin can view all projects (drafts & published)
CREATE POLICY "Authenticated users can view all projects"
ON projects
FOR SELECT
TO authenticated
USING (true);

-- Authenticated write access: Studio admin can insert new projects
CREATE POLICY "Authenticated users can create projects"
ON projects
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Authenticated update access: Studio admin can update projects
CREATE POLICY "Authenticated users can update projects"
ON projects
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Authenticated delete access: Studio admin can delete projects
CREATE POLICY "Authenticated users can delete projects"
ON projects
FOR DELETE
TO authenticated
USING (true);

-- 5. Seed initial showcase records if table is empty
INSERT INTO projects (title, slug, video_url, thumbnail_url, category, description, sort_order, featured, published)
SELECT 
  'Cybernetic Horizon - Sci-Fi Short',
  'cybernetic-horizon',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
  'Narrative / Film',
  'An evocative cinematic sci-fi trailer blending neon aesthetics, dystopian world-building, and high-energy sound design.',
  1,
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'cybernetic-horizon');

INSERT INTO projects (title, slug, video_url, thumbnail_url, category, description, sort_order, featured, published)
SELECT 
  'Apex Velocity - Automotive Commercial',
  'apex-velocity',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
  'Commercial',
  'Dynamic high-speed camera tracking, visceral engine acoustics, and aggressive lighting for next-gen electric supercar release.',
  2,
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'apex-velocity');

INSERT INTO projects (title, slug, video_url, thumbnail_url, category, description, sort_order, featured, published)
SELECT 
  'Midnight Echoes - Music Video',
  'midnight-echoes',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
  'Music Video',
  'Surreal dreamscape visuals, custom lens flares, and rhythmic cutting for alternative electronic artist.',
  3,
  false,
  true
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'midnight-echoes');
