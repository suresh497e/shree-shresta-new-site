export const categoryHref = (category: string) =>
  category === "All" ? "/" : `/category/${encodeURIComponent(category)}`;

/** Route params may arrive URL-encoded. */
export function decodeCategory(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
