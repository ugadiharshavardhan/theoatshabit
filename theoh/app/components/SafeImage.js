"use client";

import { useState } from "react";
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
  const resolvedFallback =
    fallback ||
    (category || name ? resolveProductImage("", category, name) : DEFAULT_PRODUCT_IMAGE);
  const initialSrc = src
    ? category || name
      ? resolveProductImage(src, category, name)
      : resolveBrandLogo(src)
    : resolvedFallback;

  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [hidden, setHidden] = useState(false);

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
