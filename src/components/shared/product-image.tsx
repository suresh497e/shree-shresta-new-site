"use client";
// Port of Gc: <img> that falls back to the brand logo when the product photo fails.
import { useState } from "react";
import { FALLBACK_IMAGE } from "@/lib/catalog";

interface Props {
  src?: string;
  alt?: string;
  sizes?: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: "lazy" | "eager";
  decoding?: "async" | "sync" | "auto";
  fetchPriority?: "high" | "low" | "auto";
}

export function ProductImage({ src, alt = "", className, style, loading = "lazy", decoding = "async", fetchPriority }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = !src || failed === src ? FALLBACK_IMAGE : src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={() => src && setFailed(src)}
    />
  );
}
