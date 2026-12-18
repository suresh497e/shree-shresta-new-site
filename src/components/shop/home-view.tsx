"use client";
// Port of Bl (Home, also used for /category/:categorySlug) and Cl (Hero).
import { startTransition, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronUp, Menu, Search, X } from "lucide-react";
import { useSearch } from "@/components/layout/store-shell";
import { useStorefront } from "@/context/storefront-context";
import { categoryHref } from "@/lib/categories";
import { BRAND, LOGO, TAGLINE } from "@/lib/contact";
import { ContactSection } from "./contact-section";
import { ProductCard } from "./product-card";

const FIRST_BATCH = 24;
const NEXT_BATCH = 48;

const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

function Hero() {
  return (
    <div className="hero-section">
      <div className="hero-content" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO}
          alt={BRAND}
          className="hero-logo"
          fetchPriority="high"
          loading="eager"
          decoding="sync"
        />
        <h1 className="hero-title">{TAGLINE}</h1>
        <p className="hero-subtitle">
          Discover our wood-pressed oils, ghee, millets, flours, pulses, honey, dry fruits and many more wholesome foods,
          made with traditional methods that keep nature&apos;s goodness.
        </p>
      </div>
    </div>
  );
}

export function HomeView({ category = "All" }: { category?: string }) {
  const router = useRouter();
  const { productsData, cart } = useStorefront();
  const { search, setSearch } = useSearch();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    productsData.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return counts;
  }, [productsData]);
  const categories = useMemo(() => ["All", ...categoryCounts.keys()], [categoryCounts]);

  const quantities = useMemo(() => {
    const byProduct = new Map<string, number[]>();
    cart.forEach((item) => {
      const list = byProduct.get(item.id) || [];
      list[item.selectedVariantIndex] = item.quantity;
      byProduct.set(item.id, list);
    });
    return new Map([...byProduct].map(([id, list]) => [id, Array.from(list, (n) => n || 0).join(",")]));
  }, [cart]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    // productsData is already grouped in category order.
    return productsData.filter(
      (p) =>
        (term === "" || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term)) &&
        (category === "All" || p.category === category),
    );
  }, [search, category, productsData]);

  // Render the grid in batches so the first paint stays fast.
  const [limit, setLimit] = useState(FIRST_BATCH);
  const total = visibleProducts.length;
  useEffect(() => {
    if (limit >= total) return;
    const next = Math.min(limit + NEXT_BATCH, total);
    let timer: ReturnType<typeof setTimeout>;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => startTransition(() => setLimit((n) => Math.max(n, next))), 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [limit, total]);

  return (
    <>
      <main className="main-content">
        <Hero />
        <div className="search-container">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            className="search-input"
            placeholder="Search for oils, millets..."
            aria-label="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="main-layout-columns">
          <aside className={`category-sidebar-panel ${categoriesOpen ? "mobile-open" : ""}`}>
            <div className="category-sidebar-header">
              <h3 className="category-sidebar-title">Categories</h3>
              <button className="category-drawer-close" onClick={() => setCategoriesOpen(false)} aria-label="Close Categories Menu">
                <X size={20} />
              </button>
            </div>
            <div className="category-menu-list">
              {categories.map((c) => (
                <button
                  key={c}
                  className={`category-menu-item ${category === c ? "active" : ""}`}
                  onClick={() => {
                    router.push(categoryHref(c));
                    setCategoriesOpen(false);
                    scrollToTop();
                    setSearch("");
                  }}
                >
                  <span className="category-name-text">{c}</span>
                  <span className="category-count-badge">{c === "All" ? productsData.length : categoryCounts.get(c) || 0}</span>
                </button>
              ))}
            </div>
          </aside>
          {categoriesOpen && <div className="category-drawer-overlay" onClick={() => setCategoriesOpen(false)} />}
          <div className="products-section">
            <div className="mobile-filter-bar">
              <button className="mobile-filter-btn" onClick={() => setCategoriesOpen(true)}>
                <Menu size={18} />
                <span>Categories: {category}</span>
              </button>
            </div>
            <div className="products-grid">
              {total > 0 ? (
                visibleProducts
                  .slice(0, limit)
                  .map((p, i) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      quantities={quantities.get(p.id)}
                      imagePriority={i === 0 ? "high" : i < 4 ? "eager" : undefined}
                    />
                  ))
              ) : (
                <p style={{ textAlign: "center", gridColumn: "1 / -1", color: "var(--text-muted)" }}>No products found.</p>
              )}
            </div>
          </div>
        </div>
      </main>
      <ContactSection />
      <button
        className={`scroll-top-btn ${showScrollTop ? "visible" : ""}`}
        onClick={scrollToTop}
        title="Back to Top"
        aria-label="Scroll to top"
      >
        <ChevronUp size={24} />
      </button>
    </>
  );
}
