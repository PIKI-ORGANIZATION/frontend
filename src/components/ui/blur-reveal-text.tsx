"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const BLUR_EASE = [0.2, 0.7, 0.2, 1] as const;
const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "p" | "span";

export interface BlurRevealTextProps {
  text: string;
  as?: HeadingTag;
  id?: string;
  className?: string;
  /** Gunakan "mount" untuk judul utama di atas fold (PageHeader), "inView" untuk section yang di-scroll. */
  trigger?: "mount" | "inView";
  delay?: number;
  staggerDelay?: number;
  duration?: number;
}

/**
 * Animasi Word-by-Word Blur-Fade Slide-Up yang konsisten dengan Hero Section:
 * setiap kata naik halus dari blur(8px) ke tajam saat masuk viewport / mount,
 * dan langsung tampil penuh tanpa animasi saat prefers-reduced-motion aktif.
 */
export function BlurRevealText({
  text,
  as = "h2",
  id,
  className,
  trigger = "inView",
  delay = 0,
  staggerDelay = 0.065,
  duration = 0.8,
}: BlurRevealTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const words = React.useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text],
  );

  const Tag = as;

  if (prefersReducedMotion) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: staggerDelay,
        delayChildren: delay,
      },
    },
  };

  const wordVariants = {
    hidden: {
      opacity: 0,
      y: 22,
      filter: "blur(8px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: {
        duration,
        ease: BLUR_EASE,
      },
    },
  };

  const MotionTag = motion[Tag];

  return (
    <MotionTag
      id={id}
      variants={containerVariants}
      initial="hidden"
      {...(trigger === "mount"
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: { once: true, amount: 0.2 },
          })}
      aria-label={text}
      className={className}
    >
      {words.map((word, index) => (
        <React.Fragment key={`${index}-${word}`}>
          <motion.span
            variants={wordVariants}
            aria-hidden="true"
            className="inline-block will-change-transform"
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? " " : ""}
        </React.Fragment>
      ))}
    </MotionTag>
  );
}

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
  amount?: number;
  trigger?: "mount" | "inView";
}

/**
 * Wrapper reveal ringan berbasis compositor (transform & opacity) untuk
 * konten, kartu, toolbar, dan blok informasi publik saat masuk viewport.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 22,
  duration = 0.68,
  amount = 0.12,
  trigger = "inView",
}: ScrollRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      {...(trigger === "mount"
        ? { animate: { opacity: 1, y: 0 } }
        : {
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount },
          })}
      transition={{ duration, delay, ease: REVEAL_EASE }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
