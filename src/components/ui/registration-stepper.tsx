"use client";

import * as React from "react";
import { motion, AnimatePresence, Variants, useReducedMotion } from "framer-motion";
import { CheckCircle2, Circle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepProps {
  step: number; // 1-indexed (e.g., 1, 2, 3, 4)
  title: string;
  description: string;
  content: React.ReactNode;
}

interface RegistrationStepperProps {
  className?: string;
  steps: StepProps[];
  currentStep: number; // 1-indexed (e.g., 1, 2, 3, 4)
  headerTitle: string;
  headerStatus?: string;
}

const iconVariants: Variants = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: { type: "spring", stiffness: 400, damping: 20 },
  },
};

export const RegistrationStepper = ({
  className,
  steps,
  currentStep,
  headerTitle,
  headerStatus,
}: RegistrationStepperProps) => {
  const prefersReducedMotion = useReducedMotion();
  const headingRefs = React.useRef<Record<number, HTMLHeadingElement | null>>({});
  const hasMounted = React.useRef(false);

  // Pindahkan fokus ke judul langkah aktif saat berpindah step (Modern Web Guidance)
  React.useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    const target = headingRefs.current[currentStep];
    if (target) {
      target.focus({ preventScroll: false });
    }
  }, [currentStep]);

  const contentVariants: Variants = prefersReducedMotion
    ? {
        collapsed: { height: 0, opacity: 0 },
        expanded: { height: "auto", opacity: 1, transition: { duration: 0.01 } },
      }
    : {
        collapsed: { height: 0, opacity: 0 },
        expanded: {
          height: "auto",
          opacity: 1,
          transition: { duration: 0.3, ease: "easeInOut" },
        },
      };

  return (
    <div className={cn("w-full max-w-6xl mx-auto", className)}>
      <div className="rounded-xl shadow-xl bg-card text-card-foreground">
        {/* Header Card: desktop tetap px-12 py-8, mobile & tablet lebih proporsional */}
        <div className="flex flex-col space-y-1.5 px-4 py-4 sm:px-6 sm:py-5 md:px-12 md:py-8 border-b border-border/50">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold leading-none tracking-tight text-lg sm:text-xl">
              {headerTitle}
            </h2>
            {headerStatus && (
              <span className="shrink-0 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full font-mono tabular-nums">
                {headerStatus}
              </span>
            )}
          </div>
        </div>

        {/* Stepper List */}
        <div className="px-4 py-5 sm:px-6 sm:py-6 md:px-12 md:py-10">
          <nav aria-label="Tahapan pendaftaran anggota">
            <ol className="space-y-4 md:space-y-4">
              {steps.map((step, index) => {
                const isActive = currentStep === step.step;
                const isCompleted = currentStep > step.step;
                const isLast = index === steps.length - 1;

                return (
                  <li
                    key={step.title}
                    aria-current={isActive ? "step" : undefined}
                    className="relative"
                  >
                    {/* Garis konektor vertikal pada desktop (md+) tepat di bawah lingkaran step */}
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={cn(
                          "hidden md:block absolute left-5 top-11 bottom-0 w-0.5 -translate-x-1/2",
                          isCompleted ? "bg-green-500" : "bg-border/50",
                        )}
                      />
                    )}

                    {/* Baris Header Step */}
                    <div className="flex items-start gap-3 md:gap-4">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center">
                          <AnimatePresence initial={false}>
                            {isCompleted ? (
                              <motion.div
                                key="check"
                                variants={iconVariants}
                                initial={prefersReducedMotion ? false : "hidden"}
                                animate="visible"
                                exit="hidden"
                                className="absolute"
                              >
                                <CheckCircle2
                                  className="h-8 w-8 md:h-9 md:w-9 text-green-500"
                                  aria-hidden="true"
                                />
                              </motion.div>
                            ) : (
                              <motion.div
                                key="circle"
                                initial={{ scale: 1 }}
                                animate={{
                                  scale:
                                    isActive && !prefersReducedMotion ? 1.05 : 1,
                                }}
                                transition={{ duration: 0.2 }}
                                className="absolute"
                              >
                                <Circle
                                  className={cn(
                                    "h-8 w-8 md:h-9 md:w-9 text-muted-foreground/30",
                                    isActive && "text-primary border-primary",
                                  )}
                                  aria-hidden="true"
                                />
                                <span
                                  className={cn(
                                    "absolute text-xs md:text-sm font-semibold text-muted-foreground font-mono tabular-nums",
                                    "inset-0 flex items-center justify-center",
                                    isActive &&
                                      "text-primary-foreground bg-primary rounded-full h-6 w-6 md:h-7 md:w-7 m-1",
                                  )}
                                  aria-hidden="true"
                                >
                                  {step.step}
                                </span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Konektor ringkas pada mobile hanya untuk step non-aktif */}
                        {!isLast && !isActive && (
                          <div
                            aria-hidden="true"
                            className={cn(
                              "md:hidden mt-2 h-5 w-0.5",
                              isCompleted ? "bg-green-500" : "bg-border/50",
                            )}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 mt-0.5 md:mt-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h3
                              ref={(el) => {
                                headingRefs.current[step.step] = el;
                              }}
                              tabIndex={-1}
                              className={cn(
                                "font-semibold text-base md:text-lg outline-none leading-snug",
                                isActive && "text-foreground",
                                isCompleted && "text-muted-foreground",
                                !isActive &&
                                  !isCompleted &&
                                  "text-muted-foreground/80",
                              )}
                            >
                              {step.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                              {step.description}
                            </p>
                          </div>
                          {isActive && (
                            <ChevronDown
                              className="h-5 w-5 shrink-0 text-primary transition-transform rotate-180"
                              aria-hidden="true"
                            />
                          )}
                          {isCompleted && (
                            <ChevronDown
                              className="h-5 w-5 shrink-0 text-muted-foreground/50 transition-transform"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Konten Form: full-width di mobile (< md) agar lega, ter-indent sejajar judul di desktop (md+) */}
                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div
                          key={`step-content-${step.step}`}
                          variants={contentVariants}
                          initial="collapsed"
                          animate="expanded"
                          exit="collapsed"
                          className="overflow-hidden md:pl-14"
                        >
                          <div className="pt-5 pb-3 md:pt-6 md:pb-4">
                            {step.content}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>
    </div>
  );
};
