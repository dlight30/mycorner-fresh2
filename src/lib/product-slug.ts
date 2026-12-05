/**
 * Public product URLs: /{business username}/{product slug}, for example /emmasbookstore/things-fall-apart.
 *
 * There is no slug column (and no migration): the slug is worked out from the product name, the same way on the page and in the sitemap.
 *  - The business's products are put in a fixed order (created_at, then id) and each gets slugify(name).
 *  - If two products would get the same slug, the first keeps it and the others get "-<first 8 characters of their id>".
 *  - A name that is empty after cleaning (for example only symbols), or that would clash with a real route under /[username] (such as "checkout"), also gets the id suffix.
 *  - The page also accepts any "<anything>-<id8>" address and permanently redirects it to the current slug, so an old link survives a rename.
 * Renaming a product therefore changes its URL; the redirect above covers links that already carry the id suffix. A stored slug column would make URLs permanent (see the report).
 */
export type SlugInput = { id: string; name: string; created_at?: string | null };

/** Segments that already mean something under /[username] (checkout is a real page today; the rest are kept free for the future). */
export const RESERVED_PRODUCT_SLUGS = new Set(["checkout", "cart", "order", "orders", "login", "signup", "api", "admin", "hq", "sitemap", "robots", "new"]);

export const idSuffix = (id: string) => id.replace(/-/g, "").slice(0, 8).toLowerCase();

/** Lower-case ASCII slug: accents removed, anything else becomes a single hyphen, at most 60 characters, never starts or ends with a hyphen. */
export function slugify(name: string): string {
  const s = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (s.length <= 60) return s;
  const cut = s.slice(0, 60); const at = cut.lastIndexOf("-");
  return (at > 20 ? cut.slice(0, at) : cut).replace(/-+$/, "");
}

const byCreated = (a: SlugInput, b: SlugInput) => (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id.localeCompare(b.id);

/** One slug per product of ONE business, all different from each other. Pass every product of the business (including unavailable ones) so the result is the same everywhere. */
export function assignSlugs(items: SlugInput[]): Map<string, string> {
  const out = new Map<string, string>(); const taken = new Set<string>();
  for (const it of [...items].sort(byCreated)) {
    const base = slugify(it.name);
    let slug = base && !RESERVED_PRODUCT_SLUGS.has(base) && !taken.has(base) ? base : `${base || "item"}-${idSuffix(it.id)}`;
    if (taken.has(slug)) slug = `${base || "item"}-${it.id.toLowerCase()}`; // two ids sharing 8 characters: practically impossible, but never emit a duplicate
    taken.add(slug); out.set(it.id, slug);
  }
  return out;
}

/** The product a URL segment means: an exact slug match, or an old "<anything>-<id8>" address. `exact` is false for the second kind, so the page can redirect. */
export function findBySlug<T extends SlugInput>(items: T[], slugs: Map<string, string>, segment: string): { item: T; slug: string; exact: boolean } | null {
  const seg = segment.toLowerCase();
  for (const it of items) { const s = slugs.get(it.id); if (s === seg) return { item: it, slug: s, exact: segment === s }; }
  const m = /-([0-9a-f]{8})$/.exec(seg);
  if (m) for (const it of items) { if (idSuffix(it.id) === m[1]) { const s = slugs.get(it.id)!; return { item: it, slug: s, exact: false }; } }
  return null;
}

export const productPath = (username: string, slug: string) => `/${encodeURIComponent(username.toLowerCase())}/${encodeURIComponent(slug)}`;
