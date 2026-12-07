"use client";
import { motion } from "framer-motion";

/** Fade/slide in when scrolled into view. `from` picks the direction. */
export default function Reveal({ children, delay = 0, from = "up", className }: { children: React.ReactNode; delay?: number; from?: "up" | "left" | "right" | "none"; className?: string }) {
  const off = from === "up" ? { y: 28 } : from === "left" ? { x: -36 } : from === "right" ? { x: 36 } : {};
  return (
    <motion.div className={className} initial={{ opacity: 0, ...off }} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
