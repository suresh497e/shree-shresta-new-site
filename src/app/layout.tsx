import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import "./site.css";
import "./delivery-map.css";
import { Providers } from "@/components/providers";
import { BRAND } from "@/lib/contact";
import { getProducts } from "@/lib/shopify";

const outfit = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font-outfit", display: "swap" });

const DESCRIPTION =
  "Shop wood-pressed oils, ghee, millets, flours, pulses, honey and natural foods from Shree Shresta, Hyderabad.";

const TITLE = `${BRAND} — Wood-Pressed Oils, Ghee, Millets & Natural Foods`;

export const metadata: Metadata = {
  title: {
    default: TITLE,
    template: `%s | ${BRAND}`,
  },
  description: DESCRIPTION,
  icons: { icon: "/icon.png", apple: "/apple-icon.png" },
  openGraph: {
    type: "website",
    siteName: BRAND,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/seo/share.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={outfit.variable}>
      <body style={{ fontFamily: "var(--font-outfit), Outfit, sans-serif" }}>
        <Providers products={await getProducts()}>{children}</Providers>
      </body>
    </html>
  );
}
