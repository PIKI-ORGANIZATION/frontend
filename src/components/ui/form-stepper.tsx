"use client";

import React from "react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormStepItem {
  id: string;
  label: string;
  description?: string;
}

interface FormStepperProps {
  steps: readonly FormStepItem[];
  currentStep: number;
  completedSteps?: ReadonlySet<number>;
  errorSteps?: ReadonlySet<number>;
  onStepClick?: (index: number) => void;
  canClickStep?: (index: number) => boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Stepper progres reusable untuk multi-step wizard modal atau formulir.
 * Menerapkan semantik `<nav><ol>` + `aria-current="step"` sesuai Modern Web Guidance.
 */
export function FormStepper({
  steps,
  currentStep,
  completedSteps,
  errorSteps,
  onStepClick,
  canClickStep,
  ariaLabel = "Tahapan formulir",
  className,
}: FormStepperProps) {
  const gridColsClass =
    steps.length === 2
      ? "grid-cols-2"
      : steps.length === 4
        ? "grid-cols-2 sm:grid-cols-4"
        : "grid-cols-3";

  return (
    <nav aria-label={ariaLabel} className={cn("w-full", className)}>
      <ol className={cn("grid gap-2", gridColsClass)}>
        {steps.map((step, index) => {
          const isCurrent = index === currentStep;
          const isCompleted = completedSteps?.has(index) ?? false;
          const hasError = errorSteps?.has(index) ?? false;
          const isClickable =
            Boolean(onStepClick) &&
            (canClickStep ? canClickStep(index) : index !== currentStep);

          const indicator = hasError ? (
            <span
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive"
              aria-hidden="true"
            >
              <AlertCircle className="size-3.5" />
            </span>
          ) : isCompleted && !isCurrent ? (
            <span
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            >
              <Check className="size-3" />
            </span>
          ) : (
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums",
                isCurrent
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
              aria-hidden="true"
            >
              {index + 1}
            </span>
          );

          const content = (
            <>
              {indicator}
              <span className="min-w-0 truncate text-xs font-medium">
                {step.label}
              </span>
            </>
          );

          const itemClassName = cn(
            "flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
            isCurrent
              ? "border-primary/60 bg-primary/10 text-foreground"
              : hasError
                ? "border-destructive/40 bg-destructive/5 text-destructive"
                : isCompleted
                  ? "border-border/80 bg-card text-foreground"
                  : "border-border/60 bg-muted/30 text-muted-foreground",
            isClickable &&
              !isCurrent &&
              "cursor-pointer hover:border-border hover:bg-card hover:text-foreground",
            !isClickable && !isCurrent && "cursor-default opacity-75",
          );

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className="min-w-0"
            >
              {isClickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  className={cn(
                    itemClassName,
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  )}
                >
                  {content}
                </button>
              ) : (
                <div className={itemClassName}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
