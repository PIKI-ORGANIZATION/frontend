"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { FlutedGlass } from "@paper-design/shaders-react";
import { Check, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AuthRecoveryStep {
  label: string;
  description: string;
  status: "completed" | "current" | "upcoming";
}

interface AuthSplitLayoutProps {
  children: ReactNode;
  recoverySteps?: AuthRecoveryStep[];
  securityFootnote?: string;
}

export function AuthSplitLayout({
  children,
  recoverySteps,
  securityFootnote = "Tautan pemulihan hanya berlaku 1 jam dan mencabut seluruh sesi lama setelah kata sandi diperbarui.",
}: AuthSplitLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="min-h-[calc(100vh-140px)] bg-white p-2.5 text-black antialiased [font-synthesis:none] dark:bg-[#050505] dark:text-white sm:p-3">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 sm:gap-6 lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side — Focused Form Column (selaras dengan halaman Login) */}
        <div className="relative flex min-h-[60vh] items-center justify-center rounded-2xl border border-black/10 bg-white px-4 py-8 dark:border-white/5 dark:bg-[#0a0a0c] sm:min-h-[540px] sm:px-10 sm:py-16 lg:min-h-0 lg:rounded-md lg:px-14 lg:py-20 xl:px-20">
          <div className="mx-auto w-full max-w-[460px]">{children}</div>
        </div>

        {/* Right Side — Editorial Brand & Recovery Flow Panel */}
        <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-b from-black via-[#0a1220] to-[#05070c] p-6 text-white sm:min-h-[460px] sm:p-10 md:p-12 lg:min-h-0 lg:rounded-md lg:p-16">
          {/* Background Shader (identik dengan Login) */}
          <div className="pointer-events-none absolute inset-0 z-0">
            <FlutedGlass
              size={0.89}
              shape="lines"
              angle={0}
              distortionShape="prism"
              distortion={0.5}
              shift={0}
              blur={0}
              edges={0.25}
              stretch={0}
              scale={1.11}
              fit="cover"
              highlights={0.1}
              shadows={0.2}
              grainMixer={0.1}
              grainOverlay={0.1}
              colorBack="#00000000"
              colorHighlight="#FFFFFF"
              colorShadow="#000000"
              className="h-full w-full bg-transparent"
            />
          </div>

          {/* Top: Brand Header & Motto */}
          <div className="relative z-10 max-w-[460px] lg:pt-8">
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 12, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 sm:gap-4"
            >
              <Image
                src="/logo1.png"
                alt="Logo PIKI"
                width={48}
                height={48}
                className="size-10 shrink-0 object-contain sm:size-12"
              />
              <div>
                <div className="text-sm font-semibold leading-tight text-white sm:text-base">
                  Persatuan Inteligensia Kristen Indonesia
                </div>
                <div className="mt-0.5 text-xs text-white/60">
                  Pemulihan Akses Akun Terpadu
                </div>
              </div>
            </motion.div>

            <motion.blockquote
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 16, filter: "blur(8px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.75,
                delay: 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-6 text-2xl font-light leading-tight tracking-[-0.035em] text-white/90 sm:mt-7 sm:text-3xl lg:text-[32px]"
            >
              &quot;Ad Caritas Et Veritas.&quot;
              <br />
              <span className="mt-2 block text-base opacity-75 sm:text-lg">
                Demi kasih dan kebenaran
              </span>
            </motion.blockquote>
          </div>

          {/* Bottom: Recovery Progress Card */}
          {recoverySteps && recoverySteps.length > 0 && (
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 24, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.8,
                delay: 0.18,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative z-10 mt-10 max-w-[460px] rounded-2xl border border-white/12 bg-black/55 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">
                  Alur Pemulihan Akun
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                  <ShieldCheck className="size-3.5 text-sky-400" aria-hidden="true" />
                  <span>Terenkripsi</span>
                </span>
              </div>

              <ol className="space-y-4" aria-label="Tahapan pemulihan kata sandi">
                {recoverySteps.map((step, index) => {
                  const isDone = step.status === "completed";
                  const isCurrent = step.status === "current";
                  return (
                    <li
                      key={step.label}
                      aria-current={isCurrent ? "step" : undefined}
                      className="flex items-start gap-3.5"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums transition-colors",
                          isDone && "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40",
                          isCurrent && "bg-primary text-primary-foreground shadow-sm",
                          !isDone && !isCurrent && "bg-white/10 text-white/45",
                        )}
                      >
                        {isDone ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-[13.5px] font-medium leading-snug",
                            isCurrent || isDone ? "text-white" : "text-white/50",
                          )}
                        >
                          {step.label}
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-xs leading-relaxed",
                            isCurrent ? "text-white/75" : "text-white/45",
                          )}
                        >
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-5 border-t border-white/10 pt-3.5 text-[11.5px] leading-relaxed text-white/55">
                {securityFootnote}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
