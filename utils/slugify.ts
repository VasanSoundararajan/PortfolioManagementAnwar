/**
 * Convert any string into a URL-friendly kebab-case slug
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/&/g, "-and-") // Replace & with 'and'
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, ""); // Trim - from end of text
}

type SlugQueryResult = Promise<{ data: { id: string; slug: string }[] | null; error: unknown }>;

interface SupabaseSlugClient {
  from: (table: string) => {
    select: (columns: string) => {
      ilike: (column: string, pattern: string) => SlugQueryResult & {
        neq: (column: string, value: string) => SlugQueryResult;
      };
    };
  };
}

/**
 * Ensures slug is unique in the projects table by appending an incremental suffix if needed.
 * e.g., 'apex-velocity', 'apex-velocity-2', 'apex-velocity-3'
 */
export async function generateUniqueSlug(
  supabase: unknown,
  title: string,
  excludeId?: string
): Promise<string> {
  const baseSlug = slugify(title) || "project";
  const client = supabase as SupabaseSlugClient;

  const baseFilter = client
    .from("projects")
    .select("id, slug")
    .ilike("slug", `${baseSlug}%`);

  const query = excludeId ? baseFilter.neq("id", excludeId) : baseFilter;

  const { data, error } = await query;

  if (error || !data || data.length === 0) {
    return baseSlug;
  }

  const existingSlugs = new Set(data.map((row) => row.slug));

  if (!existingSlugs.has(baseSlug)) {
    return baseSlug;
  }

  let counter = 2;
  while (existingSlugs.has(`${baseSlug}-${counter}`)) {
    counter++;
  }

  return `${baseSlug}-${counter}`;
}
