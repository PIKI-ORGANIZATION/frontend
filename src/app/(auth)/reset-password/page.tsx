"use client";

import { Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormAlert } from "@/components/ui/form-alert";
import { AuthBreadcrumb } from "@/components/auth/AuthBreadcrumb";
import {
  AuthSplitLayout,
  type AuthRecoveryStep,
} from "@/components/auth/AuthSplitLayout";
import { ApiError, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barClass: string;
  textClass: string;
  checks: {
    minLength: boolean;
    hasMixedCase: boolean;
    hasNumberOrSymbol: boolean;
  };
}

function evaluatePasswordStrength(password: string): PasswordStrength {
  const minLength = password.length >= 8;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasMixedCase = hasLower && hasUpper;
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const hasNumberOrSymbol = hasNumber || hasSymbol;

  if (!password) {
    return {
      score: 0,
      label: "Belum diisi",
      barClass: "bg-muted",
      textClass: "text-muted-foreground",
      checks: { minLength, hasMixedCase, hasNumberOrSymbol },
    };
  }

  let points = 0;
  if (minLength) points += 1;
  if (password.length >= 12) points += 1;
  if (hasMixedCase) points += 1;
  if (hasNumber && hasSymbol) points += 1;
  else if (hasNumberOrSymbol) points += 0.5;

  const score = Math.min(4, Math.max(1, Math.round(points))) as 1 | 2 | 3 | 4;

  const meta: Record<
    1 | 2 | 3 | 4,
    { label: string; barClass: string; textClass: string }
  > = {
    1: {
      label: "Lemah",
      barClass: "bg-destructive",
      textClass: "text-destructive",
    },
    2: {
      label: "Cukup",
      barClass: "bg-amber-500",
      textClass: "text-amber-600 dark:text-amber-400",
    },
    3: {
      label: "Kuat",
      barClass: "bg-primary",
      textClass: "text-primary",
    },
    4: {
      label: "Sangat Kuat",
      barClass: "bg-emerald-500",
      textClass: "text-emerald-600 dark:text-emerald-400",
    },
  };

  return {
    score,
    ...meta[score],
    checks: { minLength, hasMixedCase, hasNumberOrSymbol },
  };
}

function ResetPasswordContent() {
  const fieldId = useId();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const token = searchParams.get("token")?.trim() || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string;
    confirm?: string;
  }>({});
  const [serverError, setServerError] = useState<{
    title: string;
    message: string;
    isTokenExpired?: boolean;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [redirectSeconds, setRedirectSeconds] = useState(5);

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmInputRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  const strength = useMemo(
    () => evaluatePasswordStrength(password),
    [password],
  );

  const recoverySteps = useMemo<AuthRecoveryStep[]>(
    () => [
      {
        label: "Masukkan Email Terdaftar",
        description: "Permintaan pemulihan akun telah diterima sistem.",
        status: "completed",
      },
      {
        label: "Buka Tautan di Inbox",
        description: token
          ? "Tautan verifikasi terdeteksi dan siap digunakan."
          : "Tautan verifikasi tidak ditemukan atau sudah tidak berlaku.",
        status: token ? "completed" : "current",
      },
      {
        label: "Buat Kata Sandi Baru",
        description: isSuccess
          ? "Kata sandi berhasil diperbarui dan seluruh sesi lama dicabut."
          : "Tetapkan kata sandi baru minimal 8 karakter untuk masuk kembali.",
        status: isSuccess ? "completed" : token ? "current" : "upcoming",
      },
    ],
    [token, isSuccess],
  );

  useEffect(() => {
    if (serverError) {
      alertRef.current?.focus();
    }
  }, [serverError]);

  useEffect(() => {
    if (!isSuccess) return;
    successHeadingRef.current?.focus();
    const timer = window.setInterval(() => {
      setRedirectSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          router.push("/login");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSuccess, router]);

  const validatePassword = (val: string): string | undefined => {
    if (!val) return "Kata sandi baru wajib diisi.";
    if (val.length < 8) return "Kata sandi baru minimal 8 karakter.";
    return undefined;
  };

  const validateConfirm = (
    confirmVal: string,
    passVal: string,
  ): string | undefined => {
    if (!confirmVal) return "Konfirmasi kata sandi wajib diisi.";
    if (confirmVal !== passVal) return "Konfirmasi kata sandi belum cocok.";
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const passErr = validatePassword(password);
    const confirmErr = validateConfirm(confirmPassword, password);
    setTouched({ password: true, confirm: true });
    setFieldErrors({ password: passErr, confirm: confirmErr });

    if (passErr) {
      passwordInputRef.current?.focus();
      return;
    }
    if (confirmErr) {
      confirmInputRef.current?.focus();
      return;
    }

    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = await apiFetch<{ message?: string }>("/auth/reset-password", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ token, password }),
      });

      setIsSuccess(true);
      toast.success(
        res?.message || "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal memperbarui kata sandi. Silakan coba lagi.";
      const isTokenExpired =
        (err instanceof ApiError && err.status === 400) ||
        message.toLowerCase().includes("token") ||
        message.toLowerCase().includes("kedaluwarsa");

      setServerError({
        title: isTokenExpired
          ? "Tautan tidak valid atau sudah kedaluwarsa"
          : "Gagal mengatur ulang kata sandi",
        message,
        isTokenExpired,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const passRulesId = `${fieldId}-pass-rules`;
  const passErrorId = `${fieldId}-pass-error`;
  const confirmErrorId = `${fieldId}-confirm-error`;
  const showPassError = Boolean(touched.password && fieldErrors.password);
  const showConfirmError = Boolean(touched.confirm && fieldErrors.confirm);
  const confirmMatches =
    confirmPassword.length > 0 && confirmPassword === password;

  return (
    <AuthSplitLayout recoverySteps={recoverySteps}>
      <AuthBreadcrumb
        crumbs={[
          { label: "Login", href: "/login" },
          { label: "Atur Ulang Password" },
        ]}
        className="mb-6 sm:mb-8 lg:mb-10"
      />

      <AnimatePresence mode="wait" initial={false}>
        {!token ? (
          <motion.div
            key="invalid-token"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>

            <div>
              <h1 className="text-3xl font-medium tracking-tight text-black dark:text-white sm:text-4xl">
                Tautan Tidak Valid
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-black/65 dark:text-white/65">
                Token pengaturan ulang kata sandi tidak ditemukan pada tautan
                ini. Pastikan Anda membuka tautan lengkap dari email DPP PIKI
                atau minta tautan reset yang baru.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <Link
                href="/forgot-password"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-11 w-full gap-2 text-sm font-medium",
                )}
              >
                <span>Minta Tautan Reset Baru</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-11 w-full gap-2 text-sm font-medium dark:border-white/15",
                )}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>Kembali ke Halaman Masuk</span>
              </Link>
            </div>
          </motion.div>
        ) : isSuccess ? (
          <motion.div
            key="reset-success"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </div>

            <div>
              <h1
                ref={successHeadingRef}
                tabIndex={-1}
                className="text-3xl font-medium tracking-tight text-black outline-none dark:text-white sm:text-4xl"
              >
                Password Diperbarui
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-black/65 dark:text-white/65">
                Kata sandi baru Anda sudah aktif. Demi keamanan, seluruh sesi
                login pada perangkat lain telah dicabut secara otomatis.
              </p>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-xl bg-dashboard-surface/75 p-4 text-[13px] leading-relaxed text-muted-foreground dark:bg-white/[0.04]"
            >
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>
                Anda akan diarahkan ke halaman masuk dalam{" "}
                <strong className="font-mono font-semibold tabular-nums text-foreground">
                  {redirectSeconds} detik
                </strong>
                .
              </span>
            </div>

            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-11 w-full gap-2 text-sm font-medium",
              )}
            >
              <span>Masuk Sekarang</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </motion.div>
        ) : (
          <motion.div
            key="reset-form"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div>
              <h1 className="text-3xl font-medium tracking-tight text-black dark:text-white sm:text-4xl">
                Buat Password Baru
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-black/60 dark:text-white/60">
                Tetapkan kata sandi baru yang kuat dan mudah Anda ingat untuk
                mengamankan akun PIKI Anda.
              </p>
            </div>

            {serverError && (
              <div ref={alertRef} tabIndex={-1} className="mt-6 space-y-2 outline-none">
                <FormAlert
                  variant="error"
                  title={serverError.title}
                  message={serverError.message}
                  onDismiss={() => setServerError(null)}
                />
                {serverError.isTokenExpired && (
                  <p className="text-xs text-muted-foreground">
                    Perlu tautan baru?{" "}
                    <Link
                      href="/forgot-password"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Minta tautan reset ulang
                    </Link>
                  </p>
                )}
              </div>
            )}

            <form
              noValidate
              method="POST"
              onSubmit={handleSubmit}
              className={cn("space-y-5", serverError ? "mt-6" : "mt-8")}
            >
              {/* Kata Sandi Baru */}
              <div className="space-y-2">
                <Label htmlFor={`${fieldId}-password`}>
                  Kata Sandi Baru{" "}
                  <span aria-hidden="true" className="text-destructive">
                    *
                  </span>
                </Label>

                {/* Panduan syarat diletakkan di atas input (tidak tertutup keyboard/autofill) */}
                <div
                  id={passRulesId}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"
                >
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 transition-colors",
                      strength.checks.minLength &&
                        "text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    <Check
                      className={cn(
                        "size-3.5",
                        strength.checks.minLength ? "opacity-100" : "opacity-35",
                      )}
                      aria-hidden="true"
                    />
                    Min. 8 karakter
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 transition-colors",
                      strength.checks.hasMixedCase &&
                        "text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    <Check
                      className={cn(
                        "size-3.5",
                        strength.checks.hasMixedCase
                          ? "opacity-100"
                          : "opacity-35",
                      )}
                      aria-hidden="true"
                    />
                    Huruf besar &amp; kecil
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 transition-colors",
                      strength.checks.hasNumberOrSymbol &&
                        "text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    <Check
                      className={cn(
                        "size-3.5",
                        strength.checks.hasNumberOrSymbol
                          ? "opacity-100"
                          : "opacity-35",
                      )}
                      aria-hidden="true"
                    />
                    Angka / simbol
                  </span>
                </div>

                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    ref={passwordInputRef}
                    id={`${fieldId}-password`}
                    name="new-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    placeholder="Masukkan kata sandi baru"
                    value={password}
                    disabled={isSubmitting}
                    aria-invalid={showPassError ? "true" : "false"}
                    aria-describedby={
                      showPassError
                        ? `${passRulesId} ${passErrorId}`
                        : passRulesId
                    }
                    onChange={(e) => {
                      const next = e.target.value;
                      setPassword(next);
                      if (serverError) setServerError(null);
                      if (fieldErrors.password && !validatePassword(next)) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                      if (
                        fieldErrors.confirm &&
                        confirmPassword &&
                        confirmPassword === next
                      ) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          confirm: undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, password: true }));
                      if (password.length > 0) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: validatePassword(password),
                        }));
                      }
                    }}
                    className={cn(
                      "h-11 bg-transparent pl-10 pr-11 text-base sm:text-sm dark:border-white/20",
                      showPassError &&
                        "border-destructive focus-visible:ring-destructive/30 dark:border-destructive",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isSubmitting}
                    aria-pressed={showPassword}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi baru"
                        : "Tampilkan kata sandi baru"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Strength Meter (reserved height agar tidak menyebabkan layout shift) */}
                <div className="pt-1">
                  <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((segment) => (
                      <div
                        key={segment}
                        className={cn(
                          "h-1 rounded-full transition-colors duration-200",
                          strength.score >= segment
                            ? strength.barClass
                            : "bg-black/10 dark:bg-white/10",
                        )}
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11.5px]">
                    <span className="text-muted-foreground">
                      Kekuatan kata sandi
                    </span>
                    <span className={cn("font-medium", strength.textClass)}>
                      {strength.label}
                    </span>
                  </div>
                </div>

                {showPassError && (
                  <p
                    id={passErrorId}
                    role="alert"
                    className="text-[13px] font-medium text-destructive"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Konfirmasi Kata Sandi */}
              <div className="space-y-2">
                <Label htmlFor={`${fieldId}-confirm`}>
                  Konfirmasi Kata Sandi{" "}
                  <span aria-hidden="true" className="text-destructive">
                    *
                  </span>
                </Label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    ref={confirmInputRef}
                    id={`${fieldId}-confirm`}
                    name="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    enterKeyHint="done"
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPassword}
                    disabled={isSubmitting}
                    aria-invalid={showConfirmError ? "true" : "false"}
                    aria-describedby={
                      showConfirmError ? confirmErrorId : undefined
                    }
                    onChange={(e) => {
                      const next = e.target.value;
                      setConfirmPassword(next);
                      if (serverError) setServerError(null);
                      if (fieldErrors.confirm && next === password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          confirm: undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, confirm: true }));
                      if (confirmPassword.length > 0) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          confirm: validateConfirm(confirmPassword, password),
                        }));
                      }
                    }}
                    className={cn(
                      "h-11 bg-transparent pl-10 pr-11 text-base sm:text-sm dark:border-white/20",
                      showConfirmError &&
                        "border-destructive focus-visible:ring-destructive/30 dark:border-destructive",
                      !showConfirmError &&
                        confirmMatches &&
                        "border-emerald-500/60 dark:border-emerald-400/50",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    disabled={isSubmitting}
                    aria-pressed={showConfirmPassword}
                    aria-label={
                      showConfirmPassword
                        ? "Sembunyikan konfirmasi kata sandi"
                        : "Tampilkan konfirmasi kata sandi"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {showConfirmError ? (
                  <p
                    id={confirmErrorId}
                    role="alert"
                    className="text-[13px] font-medium text-destructive"
                  >
                    {fieldErrors.confirm}
                  </p>
                ) : confirmMatches ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3.5" aria-hidden="true" />
                    <span>Kata sandi cocok</span>
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="h-11 w-full cursor-pointer text-sm font-medium"
              >
                {isSubmitting && (
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {isSubmitting
                  ? "Menyimpan kata sandi..."
                  : "Simpan Password Baru"}
              </Button>
            </form>

            <div className="mt-8 flex items-center justify-center">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "link", size: "sm" }),
                  "gap-1.5 px-0 text-muted-foreground hover:text-foreground",
                )}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Kembali ke halaman masuk</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthSplitLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthSplitLayout>
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            <span>Memuat halaman pemulihan...</span>
          </div>
        </AuthSplitLayout>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
