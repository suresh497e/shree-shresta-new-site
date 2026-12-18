"use client";
// Port of Tl/El (ProductCard). `quantities` is a comma-joined string so memo() can compare it cheaply.
import { memo } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { DiscountBadge, PriceTag } from "@/components/shared/price-tag";
import { ProductImage } from "@/components/shared/product-image";
import { useCartActions } from "@/context/storefront-context";
import { getDiscount, type Product } from "@/lib/catalog";

const stepButton: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "white",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  padding: "0.2rem",
  fontSize: "0.95rem",
  fontWeight: "bold",
};

interface Props {
  product: Product;
  quantities?: string;
  imagePriority?: "high" | "eager";
}

export const ProductCard = memo(function ProductCard({ product, quantities = "", imagePriority }: Props) {
  const { addToCart, changeQuantity } = useCartActions();
  const counts = quantities ? quantities.split(",").map(Number) : [];
  const inactive = product.isActive === false;
  const href = `/product/${product.id}`;
  return (
    <div className={`product-card ${inactive ? "inactive" : ""}`}>
      <Link
        href={href}
        className="product-image-container"
        style={{ display: "block", textDecoration: "none" }}
        aria-label={`View details for ${product.name}`}
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          className="product-image"
          loading={imagePriority ? "eager" : "lazy"}
          fetchPriority={imagePriority === "high" ? "high" : undefined}
        />
        {inactive && <div className="out-of-stock-overlay">Out of Stock</div>}
      </Link>
      <div className="product-info" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <span className="product-category">{product.category}</span>
        <Link href={href} className="product-name" style={{ textDecoration: "none", color: "inherit" }}>
          {product.name}
        </Link>
        <p className="product-desc" style={{ marginBottom: "auto" }}>
          {product.description || "Fresh, pure, and crafted with care."}
        </p>
        <div
          className="catalog-variants-list"
          style={{ display: "flex", flexDirection: "column", gap: "0.45rem", margin: "0.75rem 0 0.25rem 0" }}
        >
          {product.variants.map((variant, i) => {
            const qty = counts[i] || 0;
            const inCart = qty > 0;
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.5rem",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  padding: "0.35rem 0.6rem",
                  borderRadius: "10px",
                  background: inCart ? "var(--primary-light)" : "#f8fafc",
                  border: inCart ? "1.5px solid var(--primary)" : "1.5px solid #e2e8f0",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  color: inCart ? "var(--primary-dark)" : "var(--text-dark)",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "0.1rem" }}>
                  <span>
                    {variant.label}
                    <DiscountBadge discount={getDiscount(variant)} />
                  </span>
                  <PriceTag
                    price={variant.price}
                    originalPrice={variant.originalPrice}
                    style={{ fontWeight: 750, color: inCart ? "var(--primary-dark)" : "var(--text-muted)", fontSize: "0.85rem" }}
                  />
                </div>
                {!variant.available ? (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500 }}>Out of Stock</span>
                ) : inCart ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: "var(--primary)",
                      color: "white",
                      borderRadius: "6px",
                      padding: "0.15rem 0.35rem",
                      gap: "0.5rem",
                      boxShadow: "var(--shadow-sm)",
                    }}
                  >
                    <button onClick={() => changeQuantity(product, i, -1)} aria-label={`Decrease ${variant.label}`} style={stepButton}>
                      <Minus size={12} strokeWidth={3} />
                    </button>
                    <span style={{ fontSize: "0.8rem", fontWeight: 750, minWidth: "12px", textAlign: "center" }}>{qty}</span>
                    <button onClick={() => changeQuantity(product, i, 1)} aria-label={`Increase ${variant.label}`} style={stepButton}>
                      <Plus size={12} strokeWidth={3} />
                    </button>
                  </div>
                ) : (
                  <button className="card-variant-add-btn" onClick={() => addToCart(product, i, true)}>
                    + ADD
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
