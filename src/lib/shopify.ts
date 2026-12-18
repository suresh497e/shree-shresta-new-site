// Product catalog from the Shopify Storefront API (server only).
import "server-only";
import { cacheLife } from "next/cache";
import type { Product } from "./catalog";

const API_VERSION = "2026-10";
/** Shown for products that are in no collection and have no usable product type. */
const FALLBACK_CATEGORY = "Other";
/** Shopify's built-in home page collection is not a category. */
const IGNORED_COLLECTIONS = new Set(["frontpage"]);

// One image per product for now. To show a gallery, query `images(first: n)` here
// and add an `images` field to Product.
const PRODUCTS_QUERY = `query Products($after: String) {
  products(first: 100, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      handle
      title
      productType
      descriptionHtml
      availableForSale
      featuredImage { url(transform: { maxWidth: 800, preferredContentType: WEBP }) }
      collections(first: 20) { nodes { handle } }
      variants(first: 100) {
        nodes { title availableForSale price { amount } compareAtPrice { amount } }
      }
    }
  }
}`;

const COLLECTIONS_QUERY = `{ collections(first: 100) { nodes { handle title } } }`;

interface ShopifyProduct {
  handle: string;
  title: string;
  productType: string;
  descriptionHtml: string;
  availableForSale: boolean;
  featuredImage: { url: string } | null;
  collections: { nodes: { handle: string }[] };
  variants: {
    nodes: {
      title: string;
      availableForSale: boolean;
      price: { amount: string };
      compareAtPrice: { amount: string } | null;
    }[];
  };
}

interface ProductsPage {
  products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: ShopifyProduct[] };
}

interface Collections {
  collections: { nodes: { handle: string; title: string }[] };
}

async function storefront<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();
  if (!domain || !token) throw new Error("Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_ACCESS_TOKEN in .env");

  const res = await fetch(`https://${domain}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Shopify Storefront API responded ${res.status}`);
  const { data, errors } = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (errors?.length || !data) throw new Error(`Shopify Storefront API: ${errors?.map((e) => e.message).join("; ") || "no data"}`);
  return data;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Descriptions are rendered as plain text: keep the line breaks and bullets, drop the markup. */
function htmlToText(html: string): string {
  return html
    .replace(/\s+/g, " ")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<br[^>]*>|<\/(?:div|li|pre)>/gi, "\n")
    .replace(/<\/?(?:p|h[1-6]|ul|ol)\b[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (match, dec, hex, name) =>
      name ? (ENTITIES[name.toLowerCase()] ?? match) : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16)),
    )
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/•\s+/g, "• ")
    .replace(/\n{2,}(?=•)/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Each product is listed under one category: the smallest collection it belongs to (so "Oils"
 * wins over "Oils and Ghee"). A product in no collection joins the category its product type
 * is normally in, and otherwise uses the product type itself.
 */
function assignCategories(products: ShopifyProduct[], collections: { handle: string; title: string }[]) {
  const sizes = new Map<string, number>();
  for (const p of products) for (const c of p.collections.nodes) sizes.set(c.handle, (sizes.get(c.handle) ?? 0) + 1);
  const titles = new Map(collections.filter((c) => !IGNORED_COLLECTIONS.has(c.handle)).map((c) => [c.handle, c.title.trim()]));

  const collectionOf = (p: ShopifyProduct) => {
    const [smallest] = p.collections.nodes
      .filter((c) => titles.has(c.handle))
      .sort((a, b) => sizes.get(a.handle)! - sizes.get(b.handle)!);
    return smallest && titles.get(smallest.handle);
  };

  const byType = new Map<string, string>();
  for (const p of products) {
    const category = collectionOf(p);
    if (p.productType && category && !byType.has(p.productType)) byType.set(p.productType, category);
  }
  const order = [...titles.values()];
  const rank = (category: string) =>
    category === FALLBACK_CATEGORY ? Infinity : order.includes(category) ? order.indexOf(category) : order.length;

  return products
    .map((p) => ({ product: p, category: collectionOf(p) ?? byType.get(p.productType) ?? (p.productType || FALLBACK_CATEGORY) }))
    .sort((a, b) => (rank(a.category) === rank(b.category) ? 0 : rank(a.category) - rank(b.category)));
}

/** Every product, grouped by category in Shopify's collection order. Refreshed about once a minute. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");

  const collections = storefront<Collections>(COLLECTIONS_QUERY);
  const nodes: ShopifyProduct[] = [];
  let after: string | null = null;
  do {
    const { products }: ProductsPage = await storefront<ProductsPage>(PRODUCTS_QUERY, { after });
    nodes.push(...products.nodes);
    after = products.pageInfo.hasNextPage ? products.pageInfo.endCursor : null;
  } while (after);

  return assignCategories(nodes, (await collections).collections.nodes).map(({ product: p, category }) => ({
    id: p.handle,
    name: p.title.trim(),
    description: htmlToText(p.descriptionHtml),
    image: p.featuredImage?.url ?? "",
    category,
    isActive: p.availableForSale,
    variants: p.variants.nodes.map((v) => {
      const price = Number(v.price.amount);
      return {
        // Shopify names the only variant of a product without options "Default Title".
        label: v.title === "Default Title" ? "1 Pack" : v.title,
        price,
        originalPrice: Math.max(price, Number(v.compareAtPrice?.amount ?? 0)),
        available: v.availableForSale,
      };
    }),
  }));
}
