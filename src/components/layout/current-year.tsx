import { cacheLife } from "next/cache";

/** The copyright year, cached so the clock isn't read while prerendering. */
export async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
