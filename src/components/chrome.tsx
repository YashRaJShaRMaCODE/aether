"use client";

import dynamic from "next/dynamic";

const LiquidChrome = dynamic(() => import("./vendor/LiquidChrome"), { ssr: false });

/** Slow liquid metal behind the hero. Decorative only; still for reduced motion. */
export default function Chrome({ className }: { className?: string }) {
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div aria-hidden="true" className={className}>
      <LiquidChrome amplitude={0.3} color="#8f96a3" detail={5} exposure={0.95} frequencyX={2.4} frequencyY={2} roughness={0.25} speed={still ? 0 : 0.12} />
    </div>
  );
}
