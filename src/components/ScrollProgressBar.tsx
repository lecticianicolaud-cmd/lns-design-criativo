import React from "react";
import { motion, useScroll, useSpring } from "motion/react";

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      className="print-hide fixed left-0 right-0 top-0 h-1 z-[100] bg-amber-500 origin-left"
      style={{ scaleX }}
    />
  );
}
