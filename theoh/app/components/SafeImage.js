"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_PRODUCT_IMAGE, resolveBrandLogo, resolveProductImage } from "../lib/productImages";

export default function SafeImage({
  src,
  alt = "",
  category = "",
  name = "",
  fallback,
  hideOnError = false,
  className = "",
  ...props
}) {
  const resolvedFallback = useMemo(
    () =>
      fallback ||
      (category || name ? resolveProductImage("", category, name) : DEFAULT_PRODUCT_IMAGE),
    [fallback, category, name]
  );

  const resolvedSrc = useMemo(() => {
    if (!src) return resolvedFallback;
    if (category || name) {
      return resolveProductImage(src, category, name);
    }
    return resolveBrandLogo(src);
  }, [src, category, name, resolvedFallback]);

  const [imgSrc, setImgSrc] = useState(resolvedSrc);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setImgSrc(resolvedSrc);
    setHidden(false);
  }, [resolvedSrc]);

  if (hideOnError && hidden) {
    return null;
  }

  return (
    <img
      {...props}
      src={imgSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (imgSrc !== resolvedFallback) {
          setImgSrc(resolvedFallback);
          return;
        }
        if (hideOnError) {
          setHidden(true);
        }
      }}
    />
  );
}
