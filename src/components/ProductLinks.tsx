import Link from "next/link";
import type { Item } from "@/lib/business";
import { assignSlugs, productPath } from "@/lib/product-slug";
import { isPublicProduct } from "@/lib/product-seo";

/** Plain, crawlable links from a published business page to each of its public product pages, so Google (and visitors) can follow them.
 *  Rendered by the page itself, after the template, so none of the 17 templates change. Unavailable products have no page and no link. Shows nothing when there are none. */
export default function ProductLinks({ username, name, items }: { username: string; name: string; items: Item[] }) {
  const slugs = assignSlugs(items); // from ALL items, the same call the product page and sitemap make, so the links match
  const list = items.filter(isPublicProduct).sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order).slice(0, 500);
  if (!list.length) return null;
  return (
    <nav aria-label={`All items from ${name}`} className="mx-auto max-w-5xl px-5 pb-12 pt-2 text-sm sm:px-8">
      <h2 className="mb-3 font-semibold">All items from {name}</h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-2">{list.map((i) => <li key={i.id}><Link href={productPath(username, slugs.get(i.id)!)} className="underline">{i.name}</Link></li>)}</ul>
    </nav>
  );
}
