import { notFound } from "next/navigation";
import { ORDER_TRACKING_ENABLED } from "@/lib/features";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!ORDER_TRACKING_ENABLED) notFound();
  return children;
}
