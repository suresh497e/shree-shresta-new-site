// Product / variant types and checkout helpers. Products come from Shopify (src/lib/shopify.ts).
import storeConfigJson from "@/data/store-config.json";

/** A purchasable size of a product. */
export interface Variant {
  label: string;
  price: number;
  /** Price before discount; equals `price` when there is none. */
  originalPrice: number;
  available: boolean;
}

export interface Product {
  /** Shopify handle, also the product page's URL segment. */
  id: string;
  name: string;
  description: string;
  image: string;
  category: string;
  variants: Variant[];
  /** False when every variant is sold out. */
  isActive: boolean;
}

export interface Offer {
  id: string;
  enabled: boolean;
  type: "free_item" | "free_shipping" | string;
  threshold: number;
  freeItemQty?: number;
  label?: string;
  eligibleProducts?: { id: string | number }[];
  title?: string;
  description?: string;
  [key: string]: unknown;
}

export interface StoreConfig {
  banner?: { enabled: boolean; text: string };
  offers?: Offer[];
  welcomePopup?: { enabled: boolean; imageUrl: string };
  checkout?: { requirePhoneOtp?: boolean };
  lastUpdated?: string;
}

export const STORE_CONFIG: StoreConfig = storeConfigJson as StoreConfig;
export const FALLBACK_IMAGE = "/logo.webp";
export const MAX_QTY = 99;

/** Whole-number discount percentage for the badge, or 0. */
export const getDiscount = ({ price, originalPrice }: Variant): number =>
  originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0;

/** As: a normalized 10-digit Indian mobile number, or null. */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  let digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** js: which step checkout must go through next. */
export function nextCheckoutStep({
  paysOnline,
  dispatchAccepted,
  requirePhoneOtp,
  verifiedPhone,
  phone,
}: {
  paysOnline: boolean;
  dispatchAccepted: boolean;
  requirePhoneOtp?: boolean;
  verifiedPhone: string | null;
  phone: string | null;
}): "dispatch-notice" | "phone-otp" | "place-order" {
  if (!paysOnline && !dispatchAccepted) return "dispatch-notice";
  if (requirePhoneOtp === true && verifiedPhone !== phone) return "phone-otp";
  return "place-order";
}

export const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;
