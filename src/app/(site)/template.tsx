"use client";
import { MotionConfig, motion } from "framer-motion";

/** Soft fade between pages. Respects the visitor's "reduce motion" setting. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: "easeOut" }}>{children}</motion.div>
    </MotionConfig>
  );
}
