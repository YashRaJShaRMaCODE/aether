"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";

const LiquidChrome = dynamic(() => import("./vendor/LiquidChrome"), { ssr: false });

/** Slow liquid metal behind the hero. Decorative only; still for reduced motion. */
export default function Chrome({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={className}>
      <LiquidChrome amplitude={0.3} color="#8f96a3" detail={5} exposure={0.95} frequencyX={2.4} frequencyY={2} roughness={0.25} speed={reduce ? 0 : 0.12} />
    </div>
  );
}
