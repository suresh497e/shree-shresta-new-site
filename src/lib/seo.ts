// Title/description helpers, ported from the original bundle (Al, jl, Ml, Nl, Pl).
import type { Product } from "./catalog";
import { BRAND } from "./contact";

const truncate = (value: string, max: number) => {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text;
};

const stripMarkdown = (value: string) =>
  value
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*[*+-][ \t]+/gm, "")
    .replace(/(\*\*|__|~~)(?=\S)([^\n]*?\S)\1/g, "$2")
    .replace(/(^|[^\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])/g, "$1$2")
    .replace(/(^|[^\w_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\w_])/g, "$1$2")
    .replace(/`+/g, "");

function fromPrice(p: Product): string {
  return p.variants.length ? `₹${Math.min(...p.variants.map((v) => v.price))}` : "";
}

export function productDescription(p: Product): string {
  const price = fromPrice(p);
  const lead = `${p.name}${price ? ` — from ${price}` : ""}${p.isActive === false ? " (currently out of stock)" : ""}.`;
  const body = truncate(stripMarkdown(p.description || ""), 150);
  return truncate(body ? `${lead} ${body}` : `${lead} Traditional and natural, from ${BRAND}, Hyderabad.`, 200);
}

export const categoryDescription = (category: string) =>
  `Shop ${category} from ${BRAND} — natural foods, delivered across Hyderabad.`;
