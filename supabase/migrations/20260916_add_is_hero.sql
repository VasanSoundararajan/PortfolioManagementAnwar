-- ==============================================================================
-- Supabase Migration: Add Portfolio Hero Selection Column
-- Enforces strictly ONLY ONE active hero project across the entire database
-- ==============================================================================

-- 1. Add is_hero column with default FALSE
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS is_hero BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Performance index on is_hero
CREATE INDEX IF NOT EXISTS idx_projects_is_hero ON projects (is_hero);

-- 3. Database-level guarantee: Strictly ONLY ONE project may have is_hero = true at any time
-- A partial unique index guarantees that PostgreSQL will reject any duplicate is_hero = true
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_single_hero
  ON projects (is_hero)
  WHERE (is_hero = true);

-- 4. Automatic trigger: When any project is marked as is_hero = true,
-- automatically unset is_hero = false on all other projects
CREATE OR REPLACE FUNCTION ensure_single_hero_project()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_hero = true THEN
    UPDATE projects
    SET is_hero = false
    WHERE id <> NEW.id AND is_hero = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_ensure_single_hero ON projects;
CREATE TRIGGER trigger_ensure_single_hero
BEFORE INSERT OR UPDATE OF is_hero ON projects
FOR EACH ROW
WHEN (NEW.is_hero = true)
EXECUTE FUNCTION ensure_single_hero_project();
