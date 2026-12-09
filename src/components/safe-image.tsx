"use client";

import Image, { type ImageProps } from "next/image";
import { CarFront } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

type SafeImageProps = Omit<ImageProps, "onError"> & {
  fallbackClassName?: string;
};

/**
 * next/image з безпечним фолбеком: якщо файл відсутній або не завантажився,
 * показуємо спокійну градієнтну заглушку замість зламаної картинки.
 */
export function SafeImage({
  src,
  alt,
  className,
  fallbackClassName,
  fill,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-soft via-white to-[#dce6ff]",
          fill ? "absolute inset-0" : "relative min-h-40 w-full",
          fallbackClassName,
          className
        )}
      >
        <div
          aria-hidden="true"
          className="flex size-16 items-center justify-center rounded-full bg-white/70 text-brand ring-1 ring-brand/15"
        >
          <CarFront className="size-7" strokeWidth={1.6} />
        </div>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      className={className}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}
