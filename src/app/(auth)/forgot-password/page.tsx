"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormAlert } from "@/components/ui/form-alert";
import {
  AuthSplitLayout,
  type AuthRecoveryStep,
} from "@/components/auth/AuthSplitLayout";
import { ApiError, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_COOLDOWN_SECONDS = 60;

function validateEmail(raw: string): string | null {
  const val = raw.trim();
  if (!val) return "Alamat email wajib diisi.";
  if (!EMAIL_REGEX.test(val)) {
    return "Masukkan alamat email yang valid, contoh: nama@email.com.";
  }
  return null;
}

export default function ForgotPasswordPage() {
  const fieldId = useId();
  const prefersReducedMotion = useReducedMotion();

  const [email, setEmail] = useState("");
  const [hasBlurred, setHasBlurred] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (serverError) {
      alertRef.current?.focus();
    }
  }, [serverError]);

  useEffect(() => {
    if (submittedEmail) {
      successHeadingRef.current?.focus();
    }
  }, [submittedEmail]);

  const recoverySteps = useMemo<AuthRecoveryStep[]>(
    () => [
      {
        label: "Masukkan Email Terdaftar",
        description: "Gunakan alamat email yang tertaut dengan akun PIKI Anda.",
        status: submittedEmail ? "completed" : "current",
      },
      {
        label: "Buka Tautan di Inbox",
        description:
          "Klik tombol Atur Ulang Kata Sandi pada email dari DPP PIKI.",
        status: submittedEmail ? "current" : "upcoming",
      },
      {
        label: "Buat Kata Sandi Baru",
        description:
          "Tetapkan kata sandi baru minimal 8 karakter untuk masuk kembali.",
        status: "upcoming",
      },
    ],
    [submittedEmail],
  );

  const requestResetLink = async (targetEmail: string, isResend = false) => {
    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = await apiFetch<{ message?: string }>(
        "/auth/forgot-password",
        {
          method: "POST",
          skipAuth: true,
          body: JSON.stringify({ email: targetEmail }),
        },
      );

      setSubmittedEmail(targetEmail);
      setCooldownSeconds(DEFAULT_COOLDOWN_SECONDS);

      toast.success(
        isResend
          ? "Permintaan pengiriman ulang telah diproses."
          : res?.message ||
              "Instruksi reset password telah dikirim ke email Anda.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const retrySec =
          typeof (err.data as { retryAfterSeconds?: unknown } | undefined)
            ?.retryAfterSeconds === "number"
            ? Math.max(
                1,
                Math.ceil(
                  (err.data as { retryAfterSeconds: number }).retryAfterSeconds,
                ),
              )
            : DEFAULT_COOLDOWN_SECONDS;
        setCooldownSeconds(retrySec);
        setServerError({
          title: "Tunggu sebentar sebelum mencoba lagi",
          message:
            err.message ||
            `Anda baru saja meminta tautan reset. Coba lagi dalam ${retrySec} detik.`,
        });
      } else {
        setServerError({
          title: "Gagal mengirim tautan reset",
          message:
            err instanceof Error
              ? err.message
              : "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    setHasBlurred(true);
    setFieldError(err);

    if (err) {
      emailInputRef.current?.focus();
      return;
    }

    await requestResetLink(email.trim());
  };

  const handleResend = async () => {
    if (!submittedEmail || cooldownSeconds > 0 || isSubmitting) return;
    await requestResetLink(submittedEmail, true);
  };

  const handleUseAnotherEmail = () => {
    setSubmittedEmail(null);
    setServerError(null);
    setFieldError(null);
    requestAnimationFrame(() => {
      emailInputRef.current?.focus();
      emailInputRef.current?.select();
    });
  };

  const emailErrorId = `${fieldId}-email-error`;
  const showFieldError = Boolean(hasBlurred && fieldError);

  return (
    <AuthSplitLayout
      recoverySteps={recoverySteps}
      backHref="/login"
      backLabel="Halaman Masuk"
    >
      <AnimatePresence mode="wait" initial={false}>
        {!submittedEmail ? (
          <motion.div
            key="request-form"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="space-y-2">
              <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[32px]">
                Atur Ulang Kata Sandi
              </h1>
              <p className="text-sm leading-relaxed text-foreground/65">
                Masukkan alamat email akun PIKI Anda. Tautan pemulihan akan
                dikirimkan dan berlaku selama 1 jam.
              </p>
            </div>

            {serverError ? (
              <div ref={alertRef} tabIndex={-1} className="mt-6 outline-none">
                <FormAlert
                  variant="error"
                  title={serverError.title}
                  message={serverError.message}
                  onDismiss={() => setServerError(null)}
                />
              </div>
            ) : null}

            <form
              noValidate
              method="POST"
              onSubmit={handleSubmit}
              className={cn("space-y-5", serverError ? "mt-6" : "mt-8")}
            >
              <div className="space-y-2.5">
                <Label
                  htmlFor={`${fieldId}-email`}
                  className="text-sm font-medium text-foreground"
                >
                  Alamat Email{" "}
                  <span aria-hidden="true" className="text-destructive">
                    *
                  </span>
                </Label>

                <Input
                  ref={emailInputRef}
                  id={`${fieldId}-email`}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="send"
                  placeholder="nama@email.com"
                  value={email}
                  disabled={isSubmitting}
                  aria-invalid={showFieldError ? "true" : "false"}
                  aria-describedby={showFieldError ? emailErrorId : undefined}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEmail(next);
                    if (serverError) setServerError(null);
                    if (fieldError && !validateEmail(next)) {
                      setFieldError(null);
                    }
                  }}
                  onBlur={() => {
                    setHasBlurred(true);
                    if (email.trim().length > 0) {
                      setFieldError(validateEmail(email));
                    }
                  }}
                  className={cn(
                    "h-12 rounded-lg border-input bg-transparent px-4 text-base md:text-sm dark:border-white/15 dark:bg-white/[0.03]",
                    showFieldError &&
                      "border-destructive focus-visible:ring-destructive/30 dark:border-destructive",
                  )}
                />

                {showFieldError ? (
                  <p
                    id={emailErrorId}
                    role="alert"
                    className="text-[13px] font-medium text-destructive"
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="h-12 w-full cursor-pointer rounded-lg text-sm font-medium"
              >
                {isSubmitting ? (
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                {isSubmitting ? "Mengirim tautan..." : "Kirim Tautan Pemulihan"}
              </Button>
            </form>

            <div className="mt-8 border-t border-border/50 pt-6 text-center text-sm text-foreground/70">
              Ingat kata sandi Anda?{" "}
              <Link
                href="/login"
                className="rounded-sm font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
              >
                Masuk ke akun
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="check-inbox"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
              <MailCheck className="size-5" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1
                ref={successHeadingRef}
                tabIndex={-1}
                className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-foreground outline-none sm:text-[32px]"
              >
                Periksa Inbox Anda
              </h1>
              <p className="text-sm leading-relaxed text-foreground/65">
                Jika alamat email berikut terdaftar di sistem PIKI, tautan
                pengaturan ulang kata sandi telah dikirimkan ke:
              </p>
              <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-border/60 bg-muted/25 px-3.5 py-2 text-[13.5px] font-medium text-foreground">
                <Mail
                  className="size-4 shrink-0 text-primary dark:text-blue-400"
                  aria-hidden="true"
                />
                <span className="truncate">{submittedEmail}</span>
              </div>
            </div>

            {serverError ? (
              <div ref={alertRef} tabIndex={-1} className="outline-none">
                <FormAlert
                  variant="warning"
                  title={serverError.title}
                  message={serverError.message}
                  onDismiss={() => setServerError(null)}
                />
              </div>
            ) : null}

            <ul
              role="status"
              aria-live="polite"
              className="space-y-2.5 rounded-lg border border-border/60 bg-muted/20 p-4 text-[13px] leading-relaxed text-foreground/70"
            >
              <li className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-primary dark:text-blue-400"
                  aria-hidden="true"
                />
                <span>
                  Tautan reset berlaku selama{" "}
                  <strong className="font-medium text-foreground">1 jam</strong>{" "}
                  sejak email dikirim.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary dark:text-blue-400"
                  aria-hidden="true"
                />
                <span>
                  Belum menerima email? Periksa folder{" "}
                  <strong className="font-medium text-foreground">
                    Spam / Promosi
                  </strong>{" "}
                  atau kirim ulang setelah hitungan selesai.
                </span>
              </li>
            </ul>

            <div className="space-y-3 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={cooldownSeconds > 0 || isSubmitting}
                aria-busy={isSubmitting}
                onClick={handleResend}
                className="h-12 w-full cursor-pointer gap-2 rounded-lg text-sm font-medium dark:border-white/15"
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="size-4" aria-hidden="true" />
                )}
                {cooldownSeconds > 0 ? (
                  <span className="tabular-nums">
                    Kirim ulang tautan ({cooldownSeconds}d)
                  </span>
                ) : (
                  <span>Kirim Ulang Tautan Reset</span>
                )}
              </Button>

              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-12 w-full rounded-lg text-sm font-medium",
                )}
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>

            <div className="border-t border-border/50 pt-5 text-center text-xs text-foreground/70">
              Salah mengetik alamat email?{" "}
              <button
                type="button"
                onClick={handleUseAnotherEmail}
                className="cursor-pointer rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
              >
                Gunakan email lain
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthSplitLayout>
  );
}
