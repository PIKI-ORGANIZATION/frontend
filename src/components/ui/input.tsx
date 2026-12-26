"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useMotionTemplate, useMotionValue, motion } from "motion/react";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const ROUNDED_TOKEN_REGEX = /^(?:[a-z0-9-]+:)?rounded(?:-[a-z0-9[\].]+)?$/;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, disabled, ...props }, ref) => {
    const radius = 100;
    const [visible, setVisible] = React.useState(false);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    function handleMouseMove({
      currentTarget,
      clientX,
      clientY,
    }: React.MouseEvent<HTMLDivElement>) {
      const { left, top } = currentTarget.getBoundingClientRect();
      mouseX.set(clientX - left);
      mouseY.set(clientY - top);
    }

    const showGlow = visible && !disabled;
    const glowBackground = useMotionTemplate`
      radial-gradient(
        ${showGlow ? radius + "px" : "0px"} circle at ${mouseX}px ${mouseY}px,
        #3b82f6,
        transparent 80%
      )
    `;

    const customRounded = className
      ?.split(/\s+/)
      .filter((token) => ROUNDED_TOKEN_REGEX.test(token))
      .join(" ");

    return (
      <div
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        className={cn("group/input relative w-full rounded-sm", customRounded)}
      >
        <input
          type={type}
          disabled={disabled}
          data-slot="input"
          className={cn(
            "flex h-12 w-full min-w-0 rounded-sm border border-input bg-transparent px-4 py-2 text-base text-foreground transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
            className,
          )}
          ref={ref}
          {...props}
        />
        <motion.div
          aria-hidden="true"
          style={{
            background: glowBackground,
            padding: "2px",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
        />
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
