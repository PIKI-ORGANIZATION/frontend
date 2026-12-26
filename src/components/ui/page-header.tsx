"use client";

import { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { BlurRevealText } from "@/components/ui/blur-reveal-text";

const EASE = [0.2, 0.7, 0.2, 1] as const;

interface PageHeaderProps {
  eyebrow: ReactNode;
  title: string;
  description: string;
  align?: "left" | "center";
  border?: boolean;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  align = "left",
  border = false,
  className,
}: PageHeaderProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "flex flex-col gap-4 mb-12 md:mb-14",
        align === "center" && "items-center text-center",
        border && "border-b border-foreground/10 pb-12",
        className,
      )}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className={cn(
          "text-xs sm:text-sm font-semibold tracking-widest uppercase text-primary flex items-center gap-2",
          align === "center" && "justify-center",
        )}
      >
        {eyebrow}
      </motion.div>

      <BlurRevealText
        as="h1"
        trigger="mount"
        text={title}
        delay={0.05}
        className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight"
      />

      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.22, ease: EASE }}
        className="text-base sm:text-lg md:text-xl text-muted-foreground font-light max-w-2xl mt-1 leading-relaxed"
      >
        {description}
      </motion.p>
    </div>
  );
}
