"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { InteractiveGridPattern } from "@/components/ui/interactive-grid-pattern";
import { setSessionCookies } from "@/lib/api";
import { cn, decodeToken } from "@/lib/utils";
import { isDashboardAdmin } from "@/lib/rbac";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import Image from "next/image";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email atau username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  remember: z.boolean().default(false).optional(),
});

type LoginValues = z.infer<typeof loginSchema>;

interface AuthErrorState {
  title: string;
  message: string;
  isCredentialError: boolean;
}

function humanizeLoginError(rawMessage?: string, status?: number): AuthErrorState {
  const normalized = (rawMessage || "").toLowerCase();

  if (
    status === 401 ||
    normalized.includes("credential") ||
    normalized.includes("kredensial") ||
    normalized.includes("password salah") ||
    normalized.includes("invalid") ||
    normalized.includes("tidak ditemukan") ||
    normalized.includes("not found")
  ) {
    return {
      title: "Gagal masuk",
      message:
        "Email/username atau password tidak sesuai. Silakan periksa kembali dan coba lagi.",
      isCredentialError: true,
    };
  }

  if (status === 429 || normalized.includes("terlalu banyak") || normalized.includes("too many")) {
    return {
      title: "Terlalu banyak percobaan",
      message:
        "Anda telah melakukan terlalu banyak percobaan masuk. Tunggu beberapa saat sebelum mencoba lagi.",
      isCredentialError: false,
    };
  }

  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("networkerror") ||
    normalized.includes("load failed")
  ) {
    return {
      title: "Koneksi terganggu",
      message:
        "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.",
      isCredentialError: false,
    };
  }

  if (status === 403 || normalized.includes("nonaktif") || normalized.includes("suspend") || normalized.includes("verifikasi")) {
    return {
      title: "Akses dibatasi",
      message:
        rawMessage ||
        "Akun Anda belum aktif atau tidak memiliki izin untuk masuk. Hubungi admin cabang Anda.",
      isCredentialError: false,
    };
  }

  return {
    title: "Gagal masuk",
    message:
      rawMessage ||
      "Terjadi kesalahan saat memproses permintaan masuk. Silakan coba beberapa saat lagi.",
    isCredentialError: false,
  };
}

function ExpiredSessionBanner() {
  const searchParams = useSearchParams();
  const [dismissed, setDismissed] = useState(false);

  if (searchParams.get("expired") !== "true" || dismissed) {
    return null;
  }

  return (
    <div className="mt-6">
      <FormAlert
        variant="warning"
        title="Sesi login berakhir"
        message="Demi keamanan akun, sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan."
        onDismiss={() => setDismissed(true)}
      />
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);
  const alertContainerRef = useRef<HTMLDivElement>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      identifier: "",
      password: "",
      remember: false,
    },
  });

  const clearAuthError = () => {
    if (authError) {
      setAuthError(null);
    }
  };

  useEffect(() => {
    if (authError) {
      alertContainerRef.current?.focus();
    }
  }, [authError]);

  const onSubmit = async (values: LoginValues) => {
    setIsLoading(true);
    setAuthError(null);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier: values.identifier.trim(),
          password: values.password,
          remember: Boolean(values.remember),
        }),
      });

      let data: { message?: string; accessToken?: string } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        setAuthError(humanizeLoginError(data.message, res.status));
        return;
      }

      if (data.accessToken) {
        setSessionCookies(data.accessToken, Boolean(values.remember));
        await queryClient.cancelQueries();
        queryClient.clear();

        toast.success("Login berhasil!");

        const user = decodeToken(data.accessToken);
        const isAdmin = isDashboardAdmin(user);

        if (isAdmin) {
          router.push("/dashboard");
        } else {
          router.push("/portal");
        }
      } else {
        setAuthError(
          humanizeLoginError("Token autentikasi tidak ditemukan di respons server."),
        );
      }
    } catch (err) {
      setAuthError(
        humanizeLoginError(
          err instanceof Error ? err.message : "Terjadi kesalahan sistem",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="min-h-[calc(100vh-140px)] bg-white p-2.5 sm:p-3 text-black antialiased [font-synthesis:none] dark:bg-[#050505] dark:text-white">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 lg:gap-0 lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side - Login Form */}
        <div className="relative flex min-h-[calc(100dvh-1.5rem)] lg:min-h-0 flex-col justify-between rounded-2xl bg-white px-5 py-6 sm:px-10 sm:py-8 lg:rounded-l-md lg:rounded-r-none lg:px-12 xl:px-16 dark:bg-[#0a0a0c]">
          {/* Top Bar: Navigasi kembali & Theme Toggle */}
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 -ml-2 text-sm font-medium text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            <ThemeToggle variant="dropdown" />
          </div>

          {/* Main Centered Sign-In Form */}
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

            <div className="space-y-2">
              <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[32px]">
                Masuk ke Portal PIKI
              </h1>
              <p className="text-sm leading-relaxed text-foreground/65">
                Gunakan email atau username terdaftar untuk mengakses KTA
                Digital dan layanan keanggotaan.
              </p>
            </div>

            <Suspense fallback={null}>
              <ExpiredSessionBanner />
            </Suspense>

            {authError ? (
              <div
                ref={alertContainerRef}
                tabIndex={-1}
                className="mt-6 outline-none"
              >
                <FormAlert
                  variant="error"
                  title={authError.title}
                  message={authError.message}
                  onDismiss={() => setAuthError(null)}
                />
              </div>
            ) : null}

            <Form {...form}>
              <form
                noValidate
                onSubmit={form.handleSubmit(onSubmit)}
                className={cn("space-y-5", authError ? "mt-6" : "mt-8")}
              >
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field, fieldState }) => {
                    const hasError = Boolean(
                      fieldState.error || authError?.isCredentialError,
                    );
                    return (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-foreground">
                          Email atau Username
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            required
                            placeholder="nama@email.com atau username"
                            autoComplete="username"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="next"
                            disabled={isLoading}
                            aria-invalid={hasError}
                            className={cn(
                              "h-12 rounded-lg border-input bg-transparent px-4 text-base md:text-sm dark:border-white/15 dark:bg-white/[0.03]",
                              hasError &&
                                "border-destructive focus-visible:ring-destructive/30 dark:border-destructive",
                            )}
                            {...field}
                            onChange={(e) => {
                              clearAuthError();
                              field.onChange(e);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field, fieldState }) => {
                    const hasError = Boolean(
                      fieldState.error || authError?.isCredentialError,
                    );
                    return (
                      <FormItem>
                        <div className="flex items-center justify-between gap-2">
                          <FormLabel
                            htmlFor="login-password"
                            className="text-sm font-medium text-foreground"
                          >
                            Kata Sandi
                          </FormLabel>
                          <Link
                            href="/forgot-password"
                            className="rounded-sm text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
                          >
                            Lupa kata sandi?
                          </Link>
                        </div>
                        <FormControl>
                          <div className="relative">
                            <Input
                              id="login-password"
                              type={showPassword ? "text" : "password"}
                              required
                              placeholder="Masukkan kata sandi"
                              autoComplete="current-password"
                              enterKeyHint="done"
                              disabled={isLoading}
                              aria-invalid={hasError}
                              className={cn(
                                "h-12 rounded-lg border-input bg-transparent px-4 pr-12 text-base md:text-sm dark:border-white/15 dark:bg-white/[0.03]",
                                hasError &&
                                  "border-destructive focus-visible:ring-destructive/30 dark:border-destructive",
                              )}
                              {...field}
                              onChange={(e) => {
                                clearAuthError();
                                field.onChange(e);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              disabled={isLoading}
                              aria-pressed={showPassword}
                              aria-label={
                                showPassword
                                  ? "Sembunyikan kata sandi"
                                  : "Tampilkan kata sandi"
                              }
                              className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-foreground/65 transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                            >
                              {showPassword ? (
                                <EyeOff className="size-4" aria-hidden="true" />
                              ) : (
                                <Eye className="size-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                {/* Ingat sesi di perangkat ini */}
                <FormField
                  control={form.control}
                  name="remember"
                  render={({ field }) => (
                    <FormItem className="space-y-0 pt-0.5">
                      <label
                        htmlFor="login-remember"
                        className={cn(
                          "inline-flex min-h-11 cursor-pointer items-center gap-2.5 select-none",
                          isLoading && "cursor-not-allowed opacity-60",
                        )}
                      >
                        <span className="relative inline-flex shrink-0 items-center justify-center">
                          <input
                            id="login-remember"
                            type="checkbox"
                            disabled={isLoading}
                            checked={Boolean(field.value)}
                            onChange={(e) => field.onChange(e.target.checked)}
                            className="peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-foreground/35 bg-transparent transition-colors checked:border-primary checked:bg-primary hover:border-foreground/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:checked:border-blue-500 dark:checked:bg-blue-500"
                          />
                          <svg
                            viewBox="0 0 14 14"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute size-3 scale-0 text-primary-foreground opacity-0 transition-[transform,opacity] duration-150 motion-reduce:transition-none peer-checked:scale-100 peer-checked:opacity-100 dark:text-white"
                          >
                            <path
                              d="M11.6666 3.5L5.24992 9.91667L2.33325 7"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        <span className="text-[13.5px] text-foreground/75">
                          Ingat saya di perangkat ini
                        </span>
                      </label>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={isLoading}
                  aria-busy={isLoading}
                  className="h-12 w-full cursor-pointer rounded-lg text-sm font-medium"
                >
                  {isLoading ? (
                    <Loader2
                      className="mr-2 size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  {isLoading ? "Memverifikasi akun..." : "Masuk ke Akun"}
                </Button>
              </form>
            </Form>

            <div className="mt-8 border-t border-border/50 pt-6 text-center text-sm text-foreground/70">
              Belum terdaftar sebagai anggota?{" "}
              <Link
                href="/register"
                className="rounded-sm font-medium text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
              >
                Daftar keanggotaan
              </Link>
            </div>
          </main>

          {/* Footer ringkas kiri */}
          <p className="text-center text-xs text-foreground/65 lg:text-left">
            © {new Date().getFullYear()} DPP PIKI · Sistem Keanggotaan Terpadu
          </p>
        </div>

        {/* Right Side - Marketing Testimonial and Mockup */}
        <div className="relative flex min-h-[420px] sm:min-h-[550px] lg:min-h-0 flex-col overflow-hidden rounded-2xl lg:rounded-r-md lg:rounded-l-none bg-linear-to-b from-black to-white p-6 text-white dark:to-[#050505] sm:p-10 md:p-12 lg:p-16">
          {/* Interactive Grid Background (seimbang & halus) */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <InteractiveGridPattern
              width={40}
              height={40}
              squares={[32, 32]}
              className={cn(
                "inset-0 h-full w-full border-0 opacity-70 [mask-image:radial-gradient(90%_80%_at_50%_45%,white_45%,transparent_100%)]",
              )}
            />
          </div>

          {/* 4-Corner Vignette Dark Overlay (pojok kiri/kanan atas & bawah) */}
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

          <div className="pointer-events-none relative z-10 h-full w-full">
            <div className="max-w-[460px] lg:pt-12">
              <motion.div
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 12, filter: "blur(6px)" }
                }
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3 sm:gap-4"
              >
                <Image
                  src="/logo1.png"
                  alt="Logo PIKI"
                  width={48}
                  height={48}
                  className="size-10 sm:size-12 shrink-0 object-contain"
                />
                <div>
                  <div className="text-sm sm:text-base font-semibold leading-tight text-white">
                    Persatuan Inteligensia Kristen Indonesia
                  </div>
                  <div className="mt-0.5 text-xs text-white/60">
                    Sistem Keanggotaan Terpadu
                  </div>
                </div>
              </motion.div>
              <motion.blockquote
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 18, filter: "blur(8px)" }
                }
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 0.8,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-6 sm:mt-7 text-2xl font-light leading-tight tracking-[-0.035em] text-white/90 sm:text-3xl lg:text-[34px]"
              >
                &quot;Ad Caritas Et Veritas.&quot;
                <br />
                <span className="text-base sm:text-xl mt-2 block opacity-80">
                  Demi kasih dan kebenaran
                </span>
              </motion.blockquote>
            </div>

            <div className="mt-10 sm:mt-12 w-full h-[300px] sm:h-[400px] md:h-[500px] lg:h-150 translate-y-[15%] sm:translate-y-[10%] overflow-hidden rounded-2xl border border-white/15 bg-black/70 p-2 shadow-[0_30px_90px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:absolute lg:left-[10%] lg:-bottom-24 lg:mt-0 lg:w-[80%] lg:max-w-none lg:origin-bottom-left lg:translate-y-0 lg:-rotate-3 xl:left-[13%] xl:-bottom-[800px] xl:w-[95%] 2xl:-bottom-[100px] 2xl:w-[95%]">
              <motion.div
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 72, filter: "blur(10px)" }
                }
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 1,
                  delay: 0.22,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="overflow-hidden h-full flex flex-col rounded-xl border border-white/10 bg-black relative"
              >
                <div className="flex items-center shrink-0 gap-1.5 border-b border-white/10 bg-black/40 px-4 py-3 select-none z-20 relative">
                  <div className="size-2 rounded-full bg-white/35" />
                  <div className="size-2 rounded-full bg-white/25" />
                  <div className="size-2 rounded-full bg-white/15" />
                  <span className="ml-4 text-[9px] font-mono tracking-wider text-white/40">
                    piki.or.id/dashboard
                  </span>
                </div>
                <div className="w-full flex-1 bg-linear-to-br from-black to-slate-900 relative">
                  <Image
                    src="/footage/image2.jpeg"
                    alt="PIKI Dashboard Preview"
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                    fill
                    priority
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
