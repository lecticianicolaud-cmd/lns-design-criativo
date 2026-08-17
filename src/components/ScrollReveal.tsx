import React from "react";
import { motion } from "motion/react";

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: "up" | "down" | "left" | "right" | "fade";
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
  margin?: string;
  key?: React.Key;
  id?: string;
}

export default function ScrollReveal({
  children,
  direction = "up",
  delay = 0,
  duration = 0.8,
  className = "",
  once = true,
  margin = "-80px",
}: ScrollRevealProps) {
  const variants = {
    hidden: {
      opacity: 0,
      y: direction === "up" ? 45 : direction === "down" ? -45 : 0,
      x: direction === "left" ? 45 : direction === "right" ? -45 : 0,
    },
    visible: {
      opacity: 1,
      y: 0,
      x: 0,
    },
  };

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin }}
      variants={variants}
      transition={{
        duration,
        delay,
        ease: [0.21, 1.02, 0.43, 1.01], // Custom smooth elegant cubic-bezier curve
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
