"use client";
// Port of the original StorefrontProvider (_c) with its three contexts:
// useStorefront (state), useCartActions (cart mutations), useCheckout (form + order placement).
// The Firebase backend is replaced by src/lib/mock-backend.ts; products are loaded from Shopify on the server and passed in.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MAX_QTY,
  nextCheckoutStep,
  normalizePhone,
  STORE_CONFIG,
  FALLBACK_IMAGE,
  type Offer,
  type Product,
  type StoreConfig,
} from "@/lib/catalog";
import {
  freeShippingThreshold,
  isDeliverableLocation,
  pendingQuote,
  quoteDelivery,
  routeDistance,
  type DeliveryLocation,
  type DeliveryQuote,
} from "@/lib/delivery";
import { processOrder, type CustomerForm, type Order } from "@/lib/mock-backend";
import { useAccount } from "./account-context";

export const ORDER_SUCCESS_KEY = "orderSuccessState";
const CART_KEY = "shreeShrestaCart";
const CUSTOMER_KEY = "shreeShrestaCustomer";
const WELCOME_SEEN_KEY = "welcomePopupSeen";
/** The original site has online payments switched off (tc = false): orders go via WhatsApp. */
const PAYS_ONLINE = false;

interface CartLine {
  productId: string;
  variantLabel: string;
  quantity: number;
}

export interface CartItem extends Product {
  cartItemId: string;
  selectedVariantIndex: number;
  variantLabel: string;
  quantity: number;
}

export interface FreeSelection {
  productId: string;
  productName: string;
  productImage: string;
}

export interface FreeCartItem extends FreeSelection {
  offerId: string;
  slotIndex: number;
}

export interface QuoteState extends DeliveryQuote {
  distanceKm: number | null;
  distanceSource: "road" | "estimated" | null;
  loading: boolean;
}

export interface OrderSuccessState {
  order: Order;
  whatsappUrl: string;
  /** Set for orders placed on a computer, which open WhatsApp Web. */
  whatsappWebUrl?: string;
}

interface StorefrontValue {
  productsData: Product[];
  productsLoading: boolean;
  storeConfig: StoreConfig;
  cart: CartItem[];
  unavailableCount: number;
  outOfStockItems: CartItem[];
  freeSelections: Record<string, (FreeSelection | null)[]>;
  freeCartItems: FreeCartItem[];
  earnedFreeItemOffers: Offer[];
  missingFreeItemCount: number;
  cartTotal: number;
  cartSavings: number;
  categoryTotals: Record<string, number>;
  removeUnavailableItems: () => void;
  checkoutStep: number;
  setCheckoutStep: (n: number) => void;
  checkoutError: string;
  setCheckoutError: (s: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (b: boolean) => void;
  isMobile: boolean;
  showWelcomePopup: boolean;
  setShowWelcomePopup: (b: boolean) => void;
}

interface CartActionsValue {
  /** silent = don't open the cart drawer. */
  addToCart: (product: Product, variantIndex: number, silent?: boolean) => void;
  changeQuantity: (product: Product, variantIndex: number, delta: number) => void;
  removeFromCart: (product: Product, variantIndex: number) => void;
  changeVariant: (product: Product, fromIndex: number, toIndex: number) => void;
  updateFreeItemSlot: (offerId: string, slotIndex: number, product: Product | null) => void;
}

interface CheckoutValue {
  submitError: string;
  formData: CustomerForm;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  setDeliveryLocation: (loc: DeliveryLocation | null) => void;
  deliveryQuote: QuoteState;
  handleCheckout: (e: { preventDefault(): void }, opts?: { dispatchAccepted?: boolean }) => Promise<void>;
  isSubmitting: boolean;
  submitStage: string;
  paysOnline: boolean;
  phoneOtpFor: string | null;
  confirmCheckoutPhone: (user: { uid: string; phone: string } | null) => void;
  cancelCheckoutOtp: () => void;
  dispatchNoticeOpen: boolean;
  acceptDispatchNotice: () => void;
  cancelDispatchNotice: () => void;
}

const StorefrontContext = createContext<StorefrontValue | null>(null);
const CartActionsContext = createContext<CartActionsValue | null>(null);
const CheckoutContext = createContext<CheckoutValue | null>(null);

const sameLine = (l: CartLine, productId: string, label: string) =>
  String(l.productId) === String(productId) && l.variantLabel === label;
const labelAt = (p: Product, i: number) => p.variants[i]?.label;
const emptyForm: CustomerForm = { name: "", phone: "", address: "", notes: "" };

function fireConfetti(isMobile: boolean) {
  const w = Math.min(window.innerWidth, 450);
  const x = isMobile ? 0.5 : (window.innerWidth - w / 2) / window.innerWidth;
  import("canvas-confetti")
    .then(({ default: confetti }) => {
      const wave = confetti.shapeFromPath({ path: "M0,0 C10,-20 30,-20 40,0 C50,20 70,20 80,0", matrix: new DOMMatrix([0.3, 0, 0, 0.3, 0, 0]) });
      const curl = confetti.shapeFromPath({ path: "M0,0 C20,10 20,30 0,40 C-20,50 -20,70 0,80", matrix: new DOMMatrix([0.3, 0, 0, 0.3, 0, 0]) });
      const ribbon = confetti.shapeFromPath({ path: "M0,0 Q15,-15 30,0 T60,0", matrix: new DOMMatrix([0.4, 0, 0, 0.4, 0, 0]) });
      const base: confetti.Options = {
        origin: { y: 0.2, x },
        zIndex: 100000,
        shapes: ["square", "circle", wave, curl, ribbon],
        colors: ["#3b82f6", "#ec4899", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444"],
        ticks: 2000,
        gravity: 1.2,
      };
      const burst = (ratio: number, opts: confetti.Options) =>
        confetti({ ...base, ...opts, particleCount: Math.floor(300 * ratio) });
      burst(0.3, { spread: 60, startVelocity: 65, scalar: 1.2 });
      burst(0.25, { spread: 90, startVelocity: 45, scalar: 0.9, decay: 0.92 });
      burst(0.2, { spread: 120, startVelocity: 30, scalar: 1.4, decay: 0.94 });
      burst(0.15, { spread: 180, startVelocity: 85, scalar: 0.8, decay: 0.9 });
      burst(0.1, { spread: 150, startVelocity: 25, scalar: 1.1, decay: 0.93 });
    })
    .catch(() => {});
}

export function StorefrontProvider({ products: productsData, children }: { products: Product[]; children: React.ReactNode }) {
  const router = useRouter();
  const { user, setUser } = useAccount();
  const storeConfig = STORE_CONFIG;

  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [freeSelections, setFreeSelections] = useState<Record<string, (FreeSelection | null)[]>>({});
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [checkoutError, setCheckoutError] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState("");
  const [phoneOtpFor, setPhoneOtpFor] = useState<string | null>(null);
  const [dispatchNoticeOpen, setDispatchNoticeOpen] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState<CustomerForm>(emptyForm);
  const [isMobile, setIsMobile] = useState(false);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  const verifiedPhone = useRef<string | null>(null);
  useEffect(() => {
    verifiedPhone.current = user?.phone || null;
  }, [user]);

  // Hydrate cart + saved customer details from localStorage after mount (avoids SSR mismatch).
  const linesRef = useRef<CartLine[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      // Runs once after mount: localStorage is not readable while prerendering.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved)) setLines(saved);
    } catch {}
    try {
      const c = localStorage.getItem(CUSTOMER_KEY);
      if (c) setFormData({ ...emptyForm, ...JSON.parse(c) });
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => {
    linesRef.current = lines;
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ ...formData, notes: "" }));
  }, [formData, hydrated]);

  // Welcome popup: shown once per session, on first interaction or after 6s (same triggers as the original).
  const popupEnabled = !!storeConfig.welcomePopup?.enabled;
  const popupUrl = storeConfig.welcomePopup?.imageUrl || "";
  useEffect(() => {
    if (!popupEnabled || !popupUrl) return;
    try {
      if (sessionStorage.getItem(WELCOME_SEEN_KEY)) return;
    } catch {}
    const img = new Image();
    img.src = popupUrl;
    const decoded = img.decode().then(
      () => true,
      () => false,
    );
    const opts = { passive: true, capture: true } as const;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const show = () => {
      cleanup();
      decoded.then((ok) => {
        if (!ok || cancelled || !img.complete) return;
        setShowWelcomePopup(true);
        try {
          sessionStorage.setItem(WELCOME_SEEN_KEY, "1");
        } catch {}
      });
    };
    const onPointer = () => {
      cleanup();
      window.addEventListener("click", onClick, opts);
      timer = setTimeout(show, 600);
    };
    const onClick = () => {
      cleanup();
      timer = setTimeout(show, 0);
    };
    const handlers: Record<string, () => void> = { scroll: show, keydown: show, pointerdown: onPointer, touchstart: onPointer };
    function cleanup() {
      clearTimeout(timer);
      Object.entries(handlers).forEach(([ev, fn]) => window.removeEventListener(ev, fn, opts));
      window.removeEventListener("click", onClick, opts);
    }
    Object.entries(handlers).forEach(([ev, fn]) => window.addEventListener(ev, fn, opts));
    timer = setTimeout(show, 6000);
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [popupEnabled, popupUrl]);

  useEffect(() => {
    const check = () => {
      const ua = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobile(ua || window.innerWidth <= 768);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const productMap = useMemo(() => new Map(productsData.map((p) => [String(p.id), p])), [productsData]);

  const cart = useMemo<CartItem[]>(
    () =>
      lines.flatMap((l) => {
        const p = productMap.get(String(l.productId));
        if (!p) return [];
        const idx = p.variants.findIndex((v) => v.label === l.variantLabel);
        return idx === -1
          ? []
          : [{
              ...p,
              isActive: p.variants[idx].available,
              cartItemId: `${p.id}-${idx}`,
              selectedVariantIndex: idx,
              variantLabel: l.variantLabel,
              quantity: l.quantity,
            }];
      }),
    [lines, productMap],
  );
  const unavailableCount = lines.length - cart.length;
  const outOfStockItems = useMemo(() => cart.filter((i) => i.isActive === false), [cart]);

  const { cartTotal, cartSavings, categoryTotals } = useMemo(() => {
    let total = 0;
    let savings = 0;
    const byCat: Record<string, number> = {};
    cart.forEach((item) => {
      const { price, originalPrice } = item.variants[item.selectedVariantIndex];
      const line = price * item.quantity;
      total += line;
      savings += (originalPrice - price) * item.quantity;
      byCat[item.category] = (byCat[item.category] || 0) + line;
    });
    return { cartTotal: total, cartSavings: savings, categoryTotals: byCat };
  }, [cart]);

  const earnedFreeItemOffers = useMemo(
    () => (storeConfig.offers || []).filter((o) => o.enabled && o.type === "free_item" && cartTotal >= o.threshold),
    [storeConfig, cartTotal],
  );
  const freeCartItems = useMemo<FreeCartItem[]>(
    () =>
      earnedFreeItemOffers.flatMap((o) =>
        (freeSelections[o.id] || [])
          .slice(0, o.freeItemQty || 1)
          .map((s, i) => (s ? { ...s, offerId: o.id, slotIndex: i } : null))
          .filter((x): x is FreeCartItem => !!x),
      ),
    [earnedFreeItemOffers, freeSelections],
  );
  const freeSlots = earnedFreeItemOffers.reduce((n, o) => n + (o.freeItemQty || 1), 0);
  const missingFreeItemCount = Math.max(0, freeSlots - freeCartItems.length);

  // Confetti when the cart crosses a new offer threshold.
  const lastThreshold = useRef(0);
  useEffect(() => {
    const offers = storeConfig.offers;
    if (!offers || offers.length === 0) return;
    const reached = offers.filter((o) => o.enabled && cartTotal >= o.threshold);
    const top = reached.length > 0 ? Math.max(...reached.map((o) => o.threshold)) : 0;
    if (top > lastThreshold.current) fireConfetti(isMobile);
    lastThreshold.current = top;
  }, [cartTotal, storeConfig, isMobile]);

  const addToCart = useCallback((product: Product, variantIndex: number, silent = false) => {
    const v = product.variants[variantIndex];
    if (!v?.available) return;
    setLines((prev) => {
      const existing = prev.find((l) => sameLine(l, product.id, v.label));
      return existing
        ? prev.map((l) => (l === existing ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + 1) } : l))
        : [...prev, { productId: product.id, variantLabel: v.label, quantity: 1 }];
    });
    if (!silent) setIsCartOpen(true);
    setCheckoutStep(1);
  }, []);

  const changeQuantity = useCallback((product: Product, variantIndex: number, delta: number) => {
    const label = labelAt(product, variantIndex);
    if (!label) return;
    setLines((prev) =>
      prev
        .map((l) => (sameLine(l, product.id, label) ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + delta) } : l))
        .filter((l) => l.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((product: Product, variantIndex: number) => {
    const label = labelAt(product, variantIndex);
    setLines((prev) => prev.filter((l) => !sameLine(l, product.id, label as string)));
  }, []);

  const changeVariant = useCallback((product: Product, fromIndex: number, toIndex: number) => {
    const from = labelAt(product, fromIndex);
    const to = labelAt(product, toIndex);
    if (!from || !to || from === to) return;
    setLines((prev) => {
      const src = prev.find((l) => sameLine(l, product.id, from));
      if (!src) return prev;
      const dst = prev.find((l) => sameLine(l, product.id, to));
      return dst
        ? prev
            .filter((l) => l !== src)
            .map((l) => (l === dst ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + src.quantity) } : l))
        : prev.map((l) => (l === src ? { ...l, variantLabel: to } : l));
    });
  }, []);

  const removeUnavailableItems = useCallback(() => {
    setLines((prev) =>
      prev.filter((l) => {
        const p = productMap.get(String(l.productId));
        return p?.variants.some((v) => v.label === l.variantLabel);
      }),
    );
  }, [productMap]);

  const updateFreeItemSlot = useCallback((offerId: string, slotIndex: number, product: Product | null) => {
    setFreeSelections((prev) => {
      const slots = [...(prev[offerId] || [])];
      slots[slotIndex] = product
        ? { productId: product.id, productName: product.name, productImage: product.image || FALLBACK_IMAGE }
        : null;
      return { ...prev, [offerId]: slots };
    });
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
    setSubmitError("");
  }, []);

  const setDeliveryLocation = useCallback((loc: DeliveryLocation | null) => {
    setFormData((f) => ({
      ...f,
      location: loc || null,
      address:
        !f.address?.trim() && loc?.label && !/^(Pinned|Current) location$/.test(loc.label) ? loc.label : f.address,
    }));
  }, []);

  // Delivery quote from the pinned location.
  const [distance, setDistance] = useState<{ key: string | null; distanceKm: number | null; source: "road" | "estimated" | null }>({
    key: null,
    distanceKm: null,
    source: null,
  });
  const locKey = isDeliverableLocation(formData.location)
    ? `${formData.location.latitude.toFixed(5)},${formData.location.longitude.toFixed(5)}`
    : null;
  useEffect(() => {
    if (!locKey) return;
    let stale = false;
    const [latitude, longitude] = locKey.split(",").map(Number);
    routeDistance({ latitude: 17.3869035, longitude: 78.3470117 }, { latitude, longitude }).then(({ distanceKm, source }) => {
      if (!stale) setDistance({ key: locKey, distanceKm, source });
    });
    return () => {
      stale = true;
    };
  }, [locKey]);
  const freeShipping = freeShippingThreshold(storeConfig.offers);
  const deliveryQuote = useMemo<QuoteState>(() => {
    if (!locKey) return { ...pendingQuote(cartTotal), distanceKm: null, distanceSource: null, loading: false };
    if (distance.key !== locKey || distance.distanceKm === null)
      return { ...pendingQuote(cartTotal), distanceKm: null, distanceSource: null, loading: true };
    return {
      ...quoteDelivery(cartTotal, distance.distanceKm, freeShipping),
      distanceKm: distance.distanceKm,
      distanceSource: distance.source,
      loading: false,
    };
  }, [locKey, distance, cartTotal, freeShipping]);

  const requestRef = useRef<{ signature: string | null; id: string | null }>({ signature: null, id: null });

  const finishOrder = (state: OrderSuccessState) => {
    requestRef.current = { signature: null, id: null };
    setLines([]);
    setFreeSelections({});
    setIsCartOpen(false);
    setFormData((f) => ({ ...f, notes: "" }));
    try {
      sessionStorage.setItem(ORDER_SUCCESS_KEY, JSON.stringify(state));
    } catch {}
    router.push("/order-success");
  };

  const handleCheckout = async (e: { preventDefault(): void }, { dispatchAccepted = false } = {}) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError("");
    if (cart.length === 0) return setSubmitError("Your cart is empty.");
    if (outOfStockItems.length > 0)
      return setSubmitError("Some items in your cart are out of stock. Please remove them to continue.");
    if (!formData.name?.trim() || !formData.address?.trim()) return setSubmitError("Please fill in your name and full address.");
    if (!normalizePhone(formData.phone)) return setSubmitError("Please enter a valid 10-digit mobile number.");
    if (!isDeliverableLocation(formData.location))
      return setSubmitError("Please set your delivery pin on the map so we can calculate the delivery charge.");
    const phone = normalizePhone(formData.phone);
    const step = nextCheckoutStep({
      paysOnline: PAYS_ONLINE,
      dispatchAccepted,
      requirePhoneOtp: storeConfig.checkout?.requirePhoneOtp,
      verifiedPhone: verifiedPhone.current,
      phone,
    });
    if (step === "dispatch-notice") return setDispatchNoticeOpen(true);
    if (step === "phone-otp") return setPhoneOtpFor(phone);

    // Open the tab during the click: browsers block popups opened after the await below.
    // If it is blocked anyway, the success page has a button for it.
    const whatsappTab = isMobile ? null : window.open("", "_blank");
    setIsSubmitting(true);
    setSubmitStage("placing");
    try {
      const payload = {
        cart: cart.map(({ id, variantLabel, selectedVariantIndex, quantity }) => ({ id, variantLabel, selectedVariantIndex, quantity })),
        freeCartItems: freeCartItems.map(({ offerId, productId }) => ({ offerId, productId })),
        formData,
        expectedSubtotal: cartTotal,
        distanceKm: deliveryQuote.distanceKm,
        distanceSource: deliveryQuote.distanceSource,
      };
      const sig = JSON.stringify(payload);
      if (requestRef.current.signature !== sig) requestRef.current = { signature: sig, id: crypto.randomUUID() };
      const result = await processOrder({ ...payload, requestId: requestRef.current.id!, offers: storeConfig.offers, products: productsData });
      if (isMobile) {
        finishOrder({ order: result.order, whatsappUrl: result.whatsappUrl });
        window.location.href = result.whatsappUrl;
      } else {
        finishOrder({ order: result.order, whatsappUrl: result.whatsappUrl, whatsappWebUrl: result.whatsappWebUrl });
        if (whatsappTab) {
          whatsappTab.opener = null;
          whatsappTab.location.href = result.whatsappWebUrl;
        }
      }
    } catch (err) {
      whatsappTab?.close();
      const message = (err as Error)?.message;
      console.error("Checkout error:", err);
      setSubmitError(
        message && message !== "internal" ? message : "We could not place your order. Please check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
      setSubmitStage("");
    }
  };

  const checkoutRef = useRef(handleCheckout);
  useEffect(() => {
    checkoutRef.current = handleCheckout;
  });

  const confirmCheckoutPhone = useCallback(
    (u: { uid: string; phone: string } | null) => {
      setUser(u);
      verifiedPhone.current = u?.phone || null;
      setPhoneOtpFor(null);
      checkoutRef.current({ preventDefault() {} }, { dispatchAccepted: true });
    },
    [setUser],
  );
  const cancelCheckoutOtp = useCallback(() => setPhoneOtpFor(null), []);
  const acceptDispatchNotice = useCallback(() => {
    setDispatchNoticeOpen(false);
    checkoutRef.current({ preventDefault() {} }, { dispatchAccepted: true });
  }, []);
  const cancelDispatchNotice = useCallback(() => setDispatchNoticeOpen(false), []);

  const storefront = useMemo<StorefrontValue>(
    () => ({
      productsData,
      productsLoading: false,
      storeConfig,
      cart,
      unavailableCount,
      outOfStockItems,
      freeSelections,
      freeCartItems,
      earnedFreeItemOffers,
      missingFreeItemCount,
      cartTotal,
      cartSavings,
      categoryTotals,
      removeUnavailableItems,
      checkoutStep,
      setCheckoutStep,
      checkoutError,
      setCheckoutError,
      isCartOpen,
      setIsCartOpen,
      isMobile,
      showWelcomePopup,
      setShowWelcomePopup,
    }),
    [
      productsData,
      storeConfig,
      cart,
      unavailableCount,
      outOfStockItems,
      freeSelections,
      freeCartItems,
      earnedFreeItemOffers,
      missingFreeItemCount,
      cartTotal,
      cartSavings,
      categoryTotals,
      removeUnavailableItems,
      checkoutStep,
      checkoutError,
      isCartOpen,
      isMobile,
      showWelcomePopup,
    ],
  );
  const cartActions = useMemo<CartActionsValue>(
    () => ({ addToCart, changeQuantity, removeFromCart, changeVariant, updateFreeItemSlot }),
    [addToCart, changeQuantity, removeFromCart, changeVariant, updateFreeItemSlot],
  );
  const checkout: CheckoutValue = {
    submitError,
    formData,
    handleInputChange,
    setDeliveryLocation,
    deliveryQuote,
    handleCheckout,
    isSubmitting,
    submitStage,
    paysOnline: PAYS_ONLINE,
    phoneOtpFor,
    confirmCheckoutPhone,
    cancelCheckoutOtp,
    dispatchNoticeOpen,
    acceptDispatchNotice,
    cancelDispatchNotice,
  };

  return (
    <StorefrontContext.Provider value={storefront}>
      <CartActionsContext.Provider value={cartActions}>
        <CheckoutContext.Provider value={checkout}>{children}</CheckoutContext.Provider>
      </CartActionsContext.Provider>
    </StorefrontContext.Provider>
  );
}

function useRequired<T>(ctx: React.Context<T | null>, name: string): T {
  const v = useContext(ctx);
  if (!v) throw new Error(`${name} must be used inside <StorefrontProvider>`);
  return v;
}
export const useStorefront = () => useRequired(StorefrontContext, "useStorefront");
export const useCartActions = () => useRequired(CartActionsContext, "useCartActions");
export const useCheckout = () => useRequired(CheckoutContext, "useCheckout");
