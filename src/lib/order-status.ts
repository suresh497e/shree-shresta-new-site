// Order status model, ported from the original bundle (Qc, $c, el, tl, nl, rl, il, al, sl, ll, ul, dl).
import { orderTotalLabel } from "./delivery";
import { istDay } from "./delivery";
import type { Order, OrderStatus } from "./mock-backend";

export const ORDER_STATUSES: { value: OrderStatus; label: string; customerLabel: string; description: string }[] = [
  { value: "new", label: "New", customerLabel: "Order placed", description: "We have received your order." },
  { value: "confirmed", label: "Confirmed", customerLabel: "Confirmed", description: "Your order is confirmed and queued for preparation." },
  { value: "preparing", label: "Preparing", customerLabel: "Being prepared", description: "Your items are being freshly prepared." },
  { value: "out_for_delivery", label: "Dispatched", customerLabel: "Dispatched", description: "Your order is on its way to you." },
  { value: "delivered", label: "Delivered", customerLabel: "Delivered", description: "Your order has been delivered. Enjoy!" },
  { value: "cancelled", label: "Cancelled", customerLabel: "Cancelled", description: "This order was cancelled." },
];
const FLOW = ORDER_STATUSES.filter((s) => s.value !== "cancelled").map((s) => s.value);
const BY_VALUE = new Map(ORDER_STATUSES.map((s) => [s.value, s]));

export const DISPATCH_NOTICE =
  "Our items are prepared fresh after you order, so your order can take anywhere from 1 to 15 hours to be dispatched. Thank you for your patience!";

type OrderLike = Partial<Order> | null | undefined;

/** tl */
export const orderStatus = (o: OrderLike): OrderStatus => (o?.status && BY_VALUE.has(o.status) ? o.status : "new");
/** nl */
export const statusInfo = (s: OrderStatus) => BY_VALUE.get(s) || BY_VALUE.get("new")!;

export interface TimelineStep {
  status: OrderStatus;
  done: boolean;
  current?: boolean;
  at: string | null;
}

/** il: the status timeline for an order. */
export function statusTimeline(o: OrderLike): TimelineStep[] {
  const status = orderStatus(o);
  const history = Array.isArray(o?.statusHistory) ? o!.statusHistory! : [];
  const times = new Map<OrderStatus, string>();
  for (const h of history) if (h && BY_VALUE.has(h.status) && typeof h.at === "string") times.set(h.status, h.at);
  if (!times.has("new") && o?.createdAt) times.set("new", o.createdAt);
  if (status === "cancelled")
    return [
      ...FLOW.filter((s) => times.has(s)).map((s) => ({ status: s, done: true, at: times.get(s)! })),
      { status: "cancelled", done: true, at: times.get("cancelled") || o?.statusUpdatedAt || null },
    ];
  const idx = FLOW.indexOf(status);
  return FLOW.map((s, i) => ({ status: s, done: i <= idx, current: i === idx, at: (i <= idx && times.get(s)) || null }));
}

/** al: only https URLs are allowed as tracking links. */
export function safeHttpsUrl(u: unknown): string | null {
  if (typeof u !== "string") return null;
  try {
    const url = new URL(u.trim());
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

const time = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
/** sl: "DD/MM/YYYY, h:mm am" in IST. */
export function formatDateTime(v: string | null | undefined): string {
  const d = new Date(v as string);
  if (!v || Number.isNaN(d.getTime())) return "";
  const [y, m, day] = istDay(d).split("-");
  return `${day}/${m}/${y}, ${time.format(d)}`;
}

const dayMonth = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
/** ll: "today, 4:30 pm" / "tomorrow, ..." / "12 Dec, ...". */
export function formatRelativeDay(v: string | null | undefined): string {
  const d = new Date(v as string);
  if (!v || Number.isNaN(d.getTime())) return "";
  const day = istDay(d);
  const today = istDay(new Date());
  const tomorrow = istDay(new Date(Date.now() + 24 * 3600_000));
  return `${day === today ? "today" : day === tomorrow ? "tomorrow" : dayMonth.format(d)}, ${time.format(d)}`;
}

/** ul: estimated-ready label while the order is still being prepared. */
export function estimatedReady(o: OrderLike): { iso: string; label: string } | null {
  if (!["new", "confirmed", "preparing"].includes(orderStatus(o))) return null;
  const label = formatRelativeDay(o?.estimatedReadyAt);
  return label ? { iso: o!.estimatedReadyAt!, label } : null;
}

/** dl: total label for an order. */
export const orderTotalText = (o: Partial<Order>) =>
  o.deliveryStatus ? orderTotalLabel({ deliveryStatus: o.deliveryStatus, total: o.total ?? 0 }) : `₹${o.total ?? 0}`;
