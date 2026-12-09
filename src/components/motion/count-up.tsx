"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type CountUpProps = {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
};

const numberFormatter = new Intl.NumberFormat("uk-UA");

export function CountUp({
  value,
  suffix = "",
  duration = 1.1,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) {
      return;
    }

    // prefers-reduced-motion перевіряємо на клієнті, щоб серверний і перший
    // клієнтський рендер збігалися (без hydration mismatch).
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const controls = animate(0, value, {
      duration: reduceMotion ? 0 : duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => controls.stop();
  }, [duration, inView, value]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span aria-hidden="true">
        {numberFormatter.format(display)}
        {suffix}
      </span>
      <span className="sr-only">
        {numberFormatter.format(value)}
        {suffix}
      </span>
    </span>
  );
}
