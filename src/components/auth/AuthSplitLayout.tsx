"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { InteractiveGridPattern } from "@/components/ui/interactive-grid-pattern";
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
  backHref?: string;
  backLabel?: string;
}

export function AuthSplitLayout({
  children,
  recoverySteps,
  securityFootnote = "Tautan pemulihan hanya berlaku 1 jam dan mencabut seluruh sesi lama setelah kata sandi diperbarui.",
  backHref = "/login",
  backLabel = "Halaman Masuk",
}: AuthSplitLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="min-h-[calc(100vh-140px)] bg-white p-2.5 text-black antialiased [font-synthesis:none] dark:bg-[#050505] dark:text-white sm:p-3">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 lg:gap-0 lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side: Focused Form Column */}
        <div className="relative flex min-h-[calc(100dvh-1.5rem)] flex-col justify-between rounded-2xl bg-white px-5 py-6 dark:bg-[#0a0a0c] sm:px-10 sm:py-8 lg:min-h-0 lg:rounded-l-md lg:rounded-r-none lg:px-12 xl:px-16">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <Link
              href={backHref}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 -ml-2 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>

            <ThemeToggle variant="dropdown" />
          </div>

          {/* Main Centered Form Content */}
          <main className="mx-auto my-auto w-full max-w-[400px] py-10 sm:py-12">
            {/* Brand lockup hanya di mobile/tablet (desktop sudah tampil di panel kanan) */}
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <Image
                src="/logo1.png"
                alt="Logo PIKI"
                width={32}
                height={32}
                className="size-8 shrink-0 object-contain"
              />
              <span className="text-sm font-semibold tracking-tight text-foreground">
                DPP PIKI
              </span>
            </div>

            {children}
          </main>

          {/* Footer ringkas kiri */}
          <p className="text-center text-xs text-foreground/65 lg:text-left">
            © {new Date().getFullYear()} DPP PIKI · Pemulihan Akses Akun
          </p>
        </div>

        {/* Right Side: Editorial Brand & Recovery Flow Panel */}
        <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-b from-black to-white p-6 text-white dark:to-[#050505] sm:min-h-[460px] sm:p-10 md:p-12 lg:min-h-0 lg:rounded-l-none lg:rounded-r-md lg:p-16">
          {/* Interactive Grid Background (seimbang & halus, identik dengan Login) */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <InteractiveGridPattern
              width={40}
              height={40}
              squares={[32, 32]}
              className="inset-0 h-full w-full border-0 opacity-70 [mask-image:radial-gradient(90%_80%_at_50%_45%,white_45%,transparent_100%)]"
            />
          </div>

          {/* 4-Corner Vignette Dark Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              backgroundImage: [
                "radial-gradient(circle at 0% 0%, rgba(0, 0, 0, 0.58) 0%, transparent 45%)",
                "radial-gradient(circle at 100% 0%, rgba(0, 0, 0, 0.58) 0%, transparent 45%)",
                "radial-gradient(circle at 0% 100%, rgba(0, 0, 0, 0.58) 0%, transparent 45%)",
                "radial-gradient(circle at 100% 100%, rgba(0, 0, 0, 0.58) 0%, transparent 45%)",
              ].join(", "),
            }}
          />

          {/* Top: Brand Header & Motto */}
          <div className="pointer-events-none relative z-10 max-w-[460px] lg:pt-8">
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
