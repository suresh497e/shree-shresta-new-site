// Local stand-in for the original site's Firebase backend (auth, Cloud Functions
// `processOrder` / `myOrders`). Orders live in this browser's localStorage; the store only
// receives an order when the customer sends the prepared WhatsApp message.
// API mirrors customerFirebase-sHQsvkUB.js: watchCustomer, sendPhoneOtp, verifyOtp,
// signOutCustomer, listMyOrders, getMyOrder, plus processOrder.
import { normalizePhone, type Product } from "./catalog";
import { WHATSAPP_NUMBER } from "./contact";
import {
  freeShippingThreshold,
  haversineKm,
  quoteDelivery,
  STORE_LOCATION,
  type DeliveryLocation,
  type DeliveryStatus,
} from "./delivery";

export const DEMO_OTP_HINT = "Demo mode: any 6-digit code works.";

export interface Customer {
  uid: string;
  phone: string;
}

export interface CustomerForm {
  name: string;
  phone: string;
  address: string;
  notes: string;
  location?: DeliveryLocation | null;
}

export type OrderStatus = "new" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";

export interface OrderItem {
  id: string;
  name: string;
  image: string;
  category: string;
  variantLabel: string;
  quantity: number;
  price: number;
  originalPrice: number;
}

export interface OrderFreeItem {
  offerId: string;
  productId: string;
  productName: string;
  productImage: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string }[];
  statusUpdatedAt?: string;
  estimatedReadyAt: string | null;
  customer: CustomerForm;
  items: OrderItem[];
  freeItems: OrderFreeItem[];
  subtotal: number;
  savings: number;
  deliveryStatus: DeliveryStatus;
  deliveryCharge: number | null;
  distanceKm: number | null;
  distanceSource?: "road" | "estimated" | null;
  billableDistanceKm: number | null;
  freeDeliveryMinimum: number | null;
  total: number;
  paymentStatus: "cod" | "paid" | "pending";
  trackingUrl?: string | null;
}

export interface ProcessOrderPayload {
  cart: { id: string; variantLabel: string; selectedVariantIndex: number; quantity: number }[];
  freeCartItems: { offerId: string; productId: string }[];
  formData: CustomerForm;
  expectedSubtotal: number;
  /** Distance the checkout quote was based on, so the order total matches it. */
  distanceKm?: number | null;
  distanceSource?: "road" | "estimated" | null;
  requestId?: string;
  offers?: unknown;
  products: Product[];
}

export interface ProcessOrderResult {
  success: true;
  order: Order;
  /** Opens the WhatsApp app. */
  whatsappUrl: string;
  /** Opens WhatsApp Web, for computers. */
  whatsappWebUrl: string;
}

const CUSTOMER_KEY = "cloneCustomerSession";
const ORDERS_KEY = "cloneOrders";
const listeners = new Set<(c: Customer | null) => void>();

const isBrowser = () => typeof window !== "undefined";
const read = <T>(key: string, fallback: T): T => {
  if (!isBrowser()) return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const codeError = (code: string, message = code) => Object.assign(new Error(message), { code });

// ---------- auth ----------
export function currentCustomer(): Customer | null {
  return read<Customer | null>(CUSTOMER_KEY, null);
}

export function watchCustomer(cb: (c: Customer | null) => void): () => void {
  listeners.add(cb);
  cb(currentCustomer());
  return () => listeners.delete(cb);
}

const emit = () => listeners.forEach((l) => l(currentCustomer()));

export interface OtpConfirmation {
  phone: string;
}

export async function sendPhoneOtp(phone: string): Promise<OtpConfirmation> {
  const p = normalizePhone(phone);
  if (!p) throw codeError("app/invalid-phone", "invalid phone");
  await delay(600);
  return { phone: p };
}

export async function verifyOtp(confirmation: OtpConfirmation, code: string): Promise<Customer> {
  await delay(500);
  if (!/^\d{6}$/.test(code)) throw codeError("auth/invalid-verification-code");
  const customer = { uid: `demo-${confirmation.phone}`, phone: confirmation.phone };
  write(CUSTOMER_KEY, customer);
  emit();
  return customer;
}

export async function signOutCustomer(): Promise<void> {
  try {
    localStorage.removeItem(CUSTOMER_KEY);
  } catch {}
  emit();
}

// ---------- orders ----------
const allOrders = () => read<Order[]>(ORDERS_KEY, []);

export async function listMyOrders(): Promise<{ orders: Order[]; cursor: null; more: false }> {
  const c = currentCustomer();
  if (!c) return { orders: [], cursor: null, more: false };
  await delay(300);
  const orders = allOrders()
    .filter((o) => normalizePhone(o.customer.phone) === c.phone)
    .map(advanceStatus)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { orders, cursor: null, more: false };
}

export async function getMyOrder(orderId: string): Promise<Order | null> {
  const c = currentCustomer();
  if (!c || typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(orderId)) return null;
  await delay(300);
  const o = allOrders().find((x) => x.id === orderId && normalizePhone(x.customer.phone) === c.phone);
  return o ? advanceStatus(o) : null;
}

/** Demo progression so tracking has something to show: status moves forward with time. */
function advanceStatus(order: Order): Order {
  if (order.status === "cancelled") return order;
  const steps: [OrderStatus, number][] = [
    ["confirmed", 2],
    ["preparing", 10],
    ["out_for_delivery", 60 * 6],
    ["delivered", 60 * 8],
  ];
  const created = new Date(order.createdAt).getTime();
  const history = [...order.statusHistory];
  let status: OrderStatus = order.status;
  for (const [s, minutes] of steps) {
    const at = created + minutes * 60_000;
    if (Date.now() >= at && !history.some((h) => h.status === s)) {
      history.push({ status: s, at: new Date(at).toISOString() });
      status = s;
    }
  }
  return { ...order, status: history[history.length - 1]?.status ?? status, statusHistory: history };
}

export async function processOrder(payload: ProcessOrderPayload): Promise<ProcessOrderResult> {
  await delay(900);
  const productById = new Map(payload.products.map((p) => [p.id, p]));
  const items: OrderItem[] = payload.cart.flatMap((line) => {
    const p = productById.get(String(line.id));
    if (!p) return [];
    const v = p.variants.find((x) => x.label === line.variantLabel);
    if (!v) return [];
    if (!v.available) throw codeError("functions/failed-precondition", `${p.name} is out of stock.`);
    return [
      {
        id: p.id,
        name: p.name,
        image: p.image,
        category: p.category,
        variantLabel: v.label,
        quantity: line.quantity,
        price: v.price,
        originalPrice: v.originalPrice,
      },
    ];
  });
  if (!items.length) throw codeError("functions/invalid-argument", "Your cart is empty.");
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  if (subtotal !== payload.expectedSubtotal)
    throw codeError("functions/failed-precondition", "Prices have changed. Please review your cart and try again.");
  const savings = items.reduce((s, i) => s + (i.originalPrice - i.price) * i.quantity, 0);

  const loc = payload.formData.location;
  const distanceKm = payload.distanceKm ?? (loc ? haversineKm(STORE_LOCATION, loc) * 1.3 : null);
  const distanceSource = payload.distanceKm == null ? "estimated" : payload.distanceSource;
  const quote = distanceKm === null ? null : quoteDelivery(subtotal, distanceKm, freeShippingThreshold(payload.offers));

  const freeItems: OrderFreeItem[] = payload.freeCartItems.flatMap(({ offerId, productId }) => {
    const p = productById.get(String(productId));
    return p ? [{ offerId, productId: p.id, productName: p.name, productImage: p.image }] : [];
  });

  const now = new Date();
  // Random, because each browser only knows its own orders and so cannot count them.
  const seq = crypto.randomUUID().slice(0, 4).toUpperCase();
  const orderNumber = `SS${now.getFullYear().toString().slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}-${seq}`;
  const order: Order = {
    id: (payload.requestId || crypto.randomUUID()).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40),
    orderNumber,
    createdAt: now.toISOString(),
    status: "new",
    statusHistory: [{ status: "new", at: now.toISOString() }],
    estimatedReadyAt: new Date(now.getTime() + 6 * 3600_000).toISOString(),
    customer: { ...payload.formData, phone: normalizePhone(payload.formData.phone) || payload.formData.phone },
    items,
    freeItems,
    subtotal,
    savings,
    deliveryStatus: quote?.deliveryStatus ?? "pending",
    deliveryCharge: quote?.deliveryCharge ?? null,
    distanceKm,
    distanceSource,
    billableDistanceKm: quote?.billableDistanceKm ?? null,
    freeDeliveryMinimum: quote?.freeDeliveryMinimum ?? null,
    total: quote?.total ?? subtotal,
    paymentStatus: "cod",
  };
  write(ORDERS_KEY, [...allOrders(), order]);

  const lines = [
    `*New Order ${orderNumber}*`,
    "",
    ...items.map((i) => `• ${i.name} (${i.variantLabel}) × ${i.quantity} = ₹${i.price * i.quantity}`),
    ...freeItems.map((f) => `• FREE: ${f.productName}`),
    "",
    `Subtotal: ₹${subtotal}`,
    `Delivery: ${order.deliveryCharge === null ? "To be confirmed" : order.deliveryCharge === 0 ? "FREE" : `₹${order.deliveryCharge}`}`,
    `Total: ₹${order.total}`,
    "",
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
    loc ? `Map: https://www.google.com/maps?q=${loc.latitude},${loc.longitude}` : "",
    order.customer.notes ? `Notes: ${order.customer.notes}` : "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  const text = encodeURIComponent(lines.join("\n"));
  return {
    success: true,
    order,
    whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`,
    whatsappWebUrl: `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${text}`,
  };
}
