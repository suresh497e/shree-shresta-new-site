import { Footer } from "@/components/layout/footer";
import { StoreShell } from "@/components/layout/store-shell";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell footer={<Footer />}>{children}</StoreShell>;
}
