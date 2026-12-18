import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading } from "@/components/account/account-view";
import { OrderTrackingView } from "@/components/account/order-tracking-view";

export const metadata: Metadata = { title: "Track order" };

export default function OrderTrackingPage({ params }: PageProps<"/account/orders/[orderId]">) {
  return (
    <Suspense fallback={<AccountLoading />}>
      {params.then(({ orderId }) => (
        <OrderTrackingView orderId={orderId} />
      ))}
    </Suspense>
  );
}
