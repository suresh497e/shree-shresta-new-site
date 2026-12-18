"use client";
// Port of Sc (Header + welcome popup).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, Package, ShoppingCart, X } from "lucide-react";
import { BRAND, LOGO } from "@/lib/contact";
import { ORDER_TRACKING_ENABLED } from "@/lib/features";
import { useStorefront } from "@/context/storefront-context";

interface Props {
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onClearSearch: () => void;
}

export function Header({ onOpenAbout, onOpenContact, onClearSearch }: Props) {
  const router = useRouter();
  const { storeConfig, cart, cartTotal, isMobile, showWelcomePopup, setShowWelcomePopup, setIsCartOpen, setCheckoutStep } =
    useStorefront();
  const [menuOpen, setMenuOpen] = useState(false);
  const popupImage = showWelcomePopup ? storeConfig.welcomePopup?.imageUrl : undefined;

  useEffect(() => {
    if (!popupImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowWelcomePopup(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popupImage, setShowWelcomePopup]);

  const goHome = () => {
    onClearSearch();
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    router.push("/");
  };
  const goAccount = () => {
    setMenuOpen(false);
    router.push("/account");
  };

  return (
    <>
      <header className="header">
        <div className="brand" onClick={goHome} style={{ cursor: "pointer" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt={BRAND} className="header-logo-thin" />
        </div>
        {storeConfig.banner?.enabled && storeConfig.banner.text && (
          <div className="promo-ticker">
            <span className="promo-ticker-text">
              {storeConfig.banner.text.split("\n").map((line, i, all) => (
                <span key={i}>
                  {line}
                  {i < all.length - 1 && <span style={{ display: "inline-block", width: "4rem" }} />}
                </span>
              ))}
            </span>
          </div>
        )}
        <nav className="header-nav">
          <button className="nav-link" onClick={goHome}>
            Home
          </button>
          <button className="nav-link" onClick={onOpenAbout}>
            About Us
          </button>
          <button className="nav-link" onClick={onOpenContact}>
            Contact Us
          </button>
        </nav>
        <div className="header-actions" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {ORDER_TRACKING_ENABLED && (
            <button className="account-toggle" onClick={goAccount} aria-label="Track your order" title="Track your order">
              <Package size={22} />
              <span className="account-toggle-label">Track Order</span>
            </button>
          )}
          <button
            className="cart-toggle"
            aria-label="Open cart"
            onClick={() => {
              setIsCartOpen(true);
              setCheckoutStep(1);
            }}
          >
            <ShoppingCart size={24} />
            {cartTotal > 0 && (
              <span style={{ fontSize: "1.05rem", fontWeight: 700, marginLeft: "-0.2rem" }}>₹{cartTotal}</span>
            )}
            {cart.length > 0 && <span className="cart-badge">{cart.reduce((n, i) => n + i.quantity, 0)}</span>}
          </button>
          {isMobile && (
            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle Menu"
              aria-expanded={menuOpen}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--primary-dark)",
                padding: "0.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {menuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          )}
        </div>
        {isMobile && menuOpen && (
          <div className="mobile-menu-dropdown">
            <button className="mobile-menu-link" onClick={goHome}>
              Home
            </button>
            <button
              className="mobile-menu-link"
              onClick={() => {
                onOpenAbout();
                setMenuOpen(false);
              }}
            >
              About Us
            </button>
            <button
              className="mobile-menu-link"
              onClick={() => {
                onOpenContact();
                setMenuOpen(false);
              }}
            >
              Contact Us
            </button>
            {ORDER_TRACKING_ENABLED && (
              <button className="mobile-menu-link" onClick={goAccount}>
                Track Order
              </button>
            )}
          </div>
        )}
      </header>
      {popupImage && (
        <div
          onClick={() => setShowWelcomePopup(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 99999,
            backdropFilter: "blur(5px)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "600px",
              width: "90%",
              padding: 0,
              background: "transparent",
              boxShadow: "none",
              position: "relative",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <button
              onClick={() => setShowWelcomePopup(false)}
              aria-label="Close welcome offer"
              style={{
                position: "absolute",
                top: "-15px",
                right: "-15px",
                background: "white",
                borderRadius: "50%",
                padding: "0.4rem",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                zIndex: 100000,
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={24} color="#1f2937" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={popupImage}
              alt="Welcome Offer"
              style={{
                maxWidth: "100%",
                maxHeight: "85vh",
                objectFit: "contain",
                borderRadius: "12px",
                display: "block",
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)",
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
