"use client";
// Port of bl (shop layout route): header, page, drawers, footer, cart.
import { createContext, useContext, useMemo, useState } from "react";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Header } from "./header";
import { AboutDrawer, ContactDrawer } from "./info-drawers";

const SearchContext = createContext<{ search: string; setSearch: (s: string) => void } | null>(null);

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error("useSearch must be used inside <StoreShell>");
  return ctx;
}

export function StoreShell({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  const [search, setSearch] = useState("");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const searchValue = useMemo(() => ({ search, setSearch }), [search]);
  return (
    <div className="app-container">
      <Header
        onOpenAbout={() => setAboutOpen(true)}
        onOpenContact={() => setContactOpen(true)}
        onClearSearch={() => setSearch("")}
      />
      <SearchContext.Provider value={searchValue}>{children}</SearchContext.Provider>
      <AboutDrawer isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      <ContactDrawer isOpen={contactOpen} onClose={() => setContactOpen(false)} />
      {footer}
      <CartDrawer />
    </div>
  );
}
