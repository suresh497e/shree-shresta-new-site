import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductSkeleton } from "@/components/shop/product-skeleton";
import { ProductView } from "@/components/shop/product-view";
import { productDescription } from "@/lib/seo";
import { getProducts } from "@/lib/shopify";

type Props = PageProps<"/product/[productId]">;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ productId: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productId } = await params;
  const product = (await getProducts()).find((p) => p.id === productId);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const description = productDescription(product);
  return {
    title: product.name,
    description,
    openGraph: { title: product.name, description, images: product.image ? [{ url: product.image }] : undefined },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      {params.then(({ productId }) => (
        <ProductView productId={productId} />
      ))}
    </Suspense>
  );
}
