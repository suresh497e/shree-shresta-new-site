import type { Metadata } from "next";
import { CurrentYear } from "@/components/layout/current-year";
import { OrderSuccessView } from "@/components/shop/order-success-view";

export const metadata: Metadata = { title: "Order placed" };

export default function OrderSuccessPage() {
  return <OrderSuccessView year={<CurrentYear />} />;
}
