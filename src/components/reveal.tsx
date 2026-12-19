"use client";

import { motion, useReducedMotion } from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

export function Rise({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} className={className} initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(8px)" }} transition={{ duration: 1.1, delay, ease }}>
      {children}
    </motion.div>
  );
}

export function InView({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} transition={{ duration: 1, delay, ease }} viewport={{ once: true, amount: 0.3 }} whileInView={{ opacity: 1, y: 0 }}>
      {children}
    </motion.div>
  );
}
