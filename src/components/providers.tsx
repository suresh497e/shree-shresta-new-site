"use client";
import { AccountProvider } from "@/context/account-context";
import { StorefrontProvider } from "@/context/storefront-context";
import type { Product } from "@/lib/catalog";

export function Providers({ products, children }: { products: Product[]; children: React.ReactNode }) {
  return (
    <AccountProvider>
      <StorefrontProvider products={products}>{children}</StorefrontProvider>
    </AccountProvider>
  );
}
