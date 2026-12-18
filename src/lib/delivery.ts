// Delivery pricing, ported 1:1 from the original delivery-DUG73TNB.js chunk.
export interface LatLng {
  latitude: number;
  longitude: number;
}
export interface DeliveryLocation extends LatLng {
  label?: string;
}

export const STORE_LOCATION: LatLng = Object.freeze({ latitude: 17.3869035, longitude: 78.3470117 });

export interface DeliveryCharge {
  below: number;
  perKm?: number;
  flat?: number;
}
export interface DeliverySlab {
  maxDistanceKm: number;
  freeDeliveryMinimum: number;
  local: boolean;
  charges: DeliveryCharge[];
}

export const DELIVERY_SLABS: readonly DeliverySlab[] = Object.freeze([
  { maxDistanceKm: 5, freeDeliveryMinimum: 499, local: true, charges: [{ below: 499, perKm: 10 }] },
  { maxDistanceKm: 10, freeDeliveryMinimum: 999, local: true, charges: [{ below: 999, perKm: 10 }] },
  {
    maxDistanceKm: 50,
    freeDeliveryMinimum: 1999,
    local: true,
    charges: [
      { below: 1000, perKm: 10 },
      { below: 1999, perKm: 5 },
    ],
  },
  {
    maxDistanceKm: 700,
    freeDeliveryMinimum: 3000,
    local: false,
    charges: [
      { below: 1000, flat: 300 },
      { below: 2000, flat: 200 },
      { below: 3000, flat: 100 },
    ],
  },
]);

export const MAX_DELIVERY_KM = DELIVERY_SLABS[DELIVERY_SLABS.length - 1].maxDistanceKm;
const ROAD_FACTOR = 1.3;
const ROUTE_TIMEOUT_MS = 6000;
const MAX_SERVICE_KM = 3500;

export type DeliveryStatus = "pending" | "courier" | "free" | "paid";
export interface DeliveryQuote {
  deliveryStatus: DeliveryStatus;
  deliveryCharge: number | null;
  freeDeliveryMinimum: number | null;
  billableDistanceKm: number | null;
  ratePerKm: number | null;
  total: number;
}

/** Great-circle distance in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude));
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** de/l: true when the location is a valid point we can deliver to (roughly India). */
export function isDeliverableLocation(loc: unknown): loc is DeliveryLocation {
  if (!loc || typeof loc !== "object") return false;
  const { latitude, longitude } = loc as LatLng;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180)
    return false;
  return haversineKm(STORE_LOCATION, { latitude, longitude }) <= MAX_SERVICE_KM;
}

/** Road distance via OSRM, falling back to straight-line × 1.3. */
export async function routeDistance(
  from: LatLng,
  to: LatLng,
): Promise<{ distanceKm: number; source: "road" | "estimated" }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ROUTE_TIMEOUT_MS);
  try {
    const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`, {
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Routing HTTP ${res.status}`);
    const json = await res.json();
    const meters = json?.routes?.[0]?.distance;
    if (json?.code !== "Ok" || !Number.isFinite(meters)) throw new Error("No route found");
    return { distanceKm: meters / 1000, source: "road" };
  } catch {
    return { distanceKm: haversineKm(from, to) * ROAD_FACTOR, source: "estimated" };
  } finally {
    clearTimeout(timer);
  }
}

/** u/me: quote before a location is known. */
export const pendingQuote = (subtotal: number): DeliveryQuote => ({
  deliveryStatus: "pending",
  deliveryCharge: null,
  freeDeliveryMinimum: null,
  billableDistanceKm: null,
  ratePerKm: null,
  total: subtotal,
});

/** s/fe: lowest enabled free-shipping offer threshold. */
export function freeShippingThreshold(offers: unknown): number | null {
  if (!Array.isArray(offers)) return null;
  const t = offers
    .filter((o) => o && o.enabled && o.type === "free_shipping")
    .map((o) => Number(o.threshold))
    .filter((n) => Number.isFinite(n) && n >= 0);
  return t.length ? Math.min(...t) : null;
}

/** i/ue: delivery quote for a subtotal at a distance. */
export function quoteDelivery(subtotal: number, distanceKm: number, freeShipping: number | null = null): DeliveryQuote {
  if (!Number.isFinite(subtotal) || subtotal < 0) throw new Error("Product subtotal must be a non-negative number.");
  if (!Number.isFinite(distanceKm) || distanceKm < 0) throw new Error("Delivery distance must be a non-negative number.");
  const slab = DELIVERY_SLABS.find(({ maxDistanceKm }) => distanceKm <= maxDistanceKm);
  if (!slab)
    return {
      deliveryStatus: "courier",
      deliveryCharge: null,
      freeDeliveryMinimum: null,
      billableDistanceKm: null,
      ratePerKm: null,
      total: subtotal,
    };
  const freeMin =
    slab.local && freeShipping !== null && Number.isFinite(freeShipping)
      ? Math.min(slab.freeDeliveryMinimum, freeShipping)
      : slab.freeDeliveryMinimum;
  const km = Math.max(1, Math.ceil(distanceKm));
  if (subtotal >= freeMin)
    return {
      deliveryStatus: "free",
      deliveryCharge: 0,
      freeDeliveryMinimum: freeMin,
      billableDistanceKm: km,
      ratePerKm: null,
      total: subtotal,
    };
  const charge = slab.charges.find(({ below }) => subtotal < below) || slab.charges[slab.charges.length - 1];
  const perKm = Number.isFinite(charge.perKm) ? (charge.perKm as number) : null;
  const deliveryCharge = perKm === null ? (charge.flat as number) : km * perKm;
  return {
    deliveryStatus: "paid",
    deliveryCharge,
    freeDeliveryMinimum: freeMin,
    billableDistanceKm: km,
    ratePerKm: perKm,
    total: subtotal + deliveryCharge,
  };
}

/** a: delivery charge label. */
export function deliveryChargeLabel(q: Pick<DeliveryQuote, "deliveryStatus" | "deliveryCharge">): string {
  if (q.deliveryStatus === "pending") return "To be confirmed";
  if (q.deliveryStatus === "courier") return "Courier charges apply";
  return q.deliveryCharge === 0 ? "FREE" : `₹${q.deliveryCharge}`;
}

/** o/A: order total label. */
export function orderTotalLabel(q: Pick<DeliveryQuote, "deliveryStatus" | "total">): string {
  if (q.deliveryStatus === "courier") return `₹${q.total} + courier charges`;
  if (q.deliveryStatus === "pending") return `₹${q.total} + delivery (to be confirmed)`;
  return `₹${q.total}`;
}

/** he (dateUtils): YYYY-MM-DD in IST. */
const istDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const istDay = (d: Date | string | number = new Date()) => istDate.format(new Date(d));
