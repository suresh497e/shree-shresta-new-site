import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeView } from "@/components/shop/home-view";
import { decodeCategory } from "@/lib/categories";
import { categoryDescription } from "@/lib/seo";
import { getProducts } from "@/lib/shopify";

type Props = PageProps<"/category/[categorySlug]">;

export async function generateStaticParams() {
  return [...new Set((await getProducts()).map((p) => p.category))].map((categorySlug) => ({ categorySlug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = decodeCategory((await params).categorySlug);
  return { title: category, description: categoryDescription(category) };
}

export default function CategoryPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="main-content" style={{ minHeight: "100vh" }} />}>
      {params.then(({ categorySlug }) => (
        <HomeView category={decodeCategory(categorySlug)} />
      ))}
    </Suspense>
  );
}
