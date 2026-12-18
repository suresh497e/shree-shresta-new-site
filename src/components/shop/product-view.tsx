"use client";
// Port of Vl (ProductPage).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Minus, Plus, ShoppingCart } from "lucide-react";
import { DiscountBadge, PriceTag } from "@/components/shared/price-tag";
import { ProductImage } from "@/components/shared/product-image";
import { useCartActions, useStorefront } from "@/context/storefront-context";
import { getDiscount } from "@/lib/catalog";
import { categoryHref } from "@/lib/categories";

export function ProductView({ productId }: { productId: string }) {
  const router = useRouter();
  const { productsData, cart, setIsCartOpen, setCheckoutStep } = useStorefront();
  const { addToCart, changeQuantity } = useCartActions();
  const product = productsData.find((p) => String(p.id) === productId);

  if (!product)
    return (
      <div style={{ padding: "4rem 2rem", textAlign: "center" }}>
        <h2 style={{ color: "var(--primary-dark)", marginBottom: "1rem" }}>Product not found</h2>
        <button
          onClick={() => router.push("/")}
          style={{
            background: "var(--primary)",
            color: "white",
            border: "none",
            padding: "0.75rem 1.5rem",
            borderRadius: "9999px",
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          ← Back to Store
        </button>
      </div>
    );

  const inactive = product.isActive === false;
  return (
    <div className="product-page-container">
      <nav className="product-page-breadcrumb">
        <Link href="/" className="breadcrumb-link">
          Home
        </Link>
        <span className="breadcrumb-sep">›</span>
        <Link href={categoryHref(product.category)} className="breadcrumb-link">
          {product.category}
        </Link>
        <span className="breadcrumb-sep">›</span>
        <span className="breadcrumb-current">{product.name}</span>
      </nav>
      <div className="product-page-layout">
        <div className="product-page-image-col">
          <div className="product-page-image-wrapper">
            <ProductImage src={product.image} alt={product.name} className="product-page-image" loading="eager" fetchPriority="high" />
            {inactive && <div className="out-of-stock-overlay">Out of Stock</div>}
          </div>
        </div>
        <div className="product-page-info-col">
          <span className="product-category product-page-category">{product.category}</span>
          <h1 className="product-page-title">{product.name}</h1>
          {product.description && <p className="product-page-desc">{product.description}</p>}
          <div className="product-page-variants">
            {product.variants.map((variant, i) => {
              const line = cart.find((item) => item.cartItemId === `${product.id}-${i}`);
              return (
                <div
                  key={i}
                  className="product-page-variant-row"
                  style={{
                    background: line ? "var(--primary-light)" : "#f8fafc",
                    border: line ? "1.5px solid var(--primary)" : "1.5px solid #e2e8f0",
                    color: line ? "var(--primary-dark)" : "var(--text-dark)",
                  }}
                >
                  <div className="product-page-variant-info">
                    <span className="product-page-variant-label">
                      {variant.label}
                      <DiscountBadge discount={getDiscount(variant)} />
                    </span>
                    <PriceTag
                      className="product-page-variant-price"
                      price={variant.price}
                      originalPrice={variant.originalPrice}
                    />
                  </div>
                  {!variant.available ? (
                    <span className="product-page-oos-label">Out of Stock</span>
                  ) : line ? (
                    <div className="product-page-qty-control">
                      <button className="product-page-qty-btn" onClick={() => changeQuantity(product, i, -1)} aria-label="Decrease quantity">
                        <Minus size={13} strokeWidth={3} />
                      </button>
                      <span className="product-page-qty-value">{line.quantity}</span>
                      <button className="product-page-qty-btn" onClick={() => changeQuantity(product, i, 1)} aria-label="Increase quantity">
                        <Plus size={13} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <button className="product-page-add-btn" onClick={() => addToCart(product, i, true)}>
                      + ADD
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {cart.length > 0 && (
            <button
              className="product-page-view-cart-btn"
              onClick={() => {
                setIsCartOpen(true);
                setCheckoutStep(1);
              }}
            >
              <ShoppingCart size={18} />
              View Cart ({cart.reduce((n, item) => n + item.quantity, 0)} items)
            </button>
          )}
          <button className="product-page-back-btn" onClick={() => router.back()}>
            <ChevronLeft size={16} />
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
