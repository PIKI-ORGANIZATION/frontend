"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { FlutedGlass } from "@paper-design/shaders-react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Cookies from "js-cookie";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn, decodeToken } from "@/lib/utils";
import { notifyAuthChange } from "@/hooks/useCurrentUser";
import { hasRole, ROLE_GROUPS } from "@/lib/rbac";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
import { AuthBreadcrumb } from "@/components/auth/AuthBreadcrumb";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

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
      const requestLogin = (isFromAdmin: boolean) =>
        fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            identifier: values.identifier.trim(),
            password: values.password,
            ...(isFromAdmin ? { isFromAdmin: true } : {}),
          }),
        });

      let res = await requestLogin(false);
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

      const preview = data.accessToken ? decodeToken(data.accessToken) : null;
      if (preview && hasRole(preview, ROLE_GROUPS.ADMINS)) {
        res = await requestLogin(true);
        try {
          data = await res.json();
        } catch {
          data = {};
        }
        if (!res.ok) {
          setAuthError(humanizeLoginError(data.message, res.status));
          return;
        }
      }

      if (data.accessToken) {
        // Sesuaikan dengan batas backend JWT_EXPIRES_IN=1d (maksimal 1 hari)
        const expiresIn = values.remember ? 1 : undefined;
        Cookies.set("token", data.accessToken, {
          expires: expiresIn,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        });
        await queryClient.cancelQueries();
        queryClient.clear();
        notifyAuthChange();

        toast.success("Login berhasil!");

        // Decode token untuk mendapatkan role
        const user = decodeToken(data.accessToken);
        const isAdmin = hasRole(user, ROLE_GROUPS.ADMINS);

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
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 sm:gap-6 lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side - Login Form */}
        <div className="relative flex min-h-[60vh] sm:min-h-[500px] lg:min-h-0 items-center justify-center rounded-2xl lg:rounded-md border border-black/10 bg-white px-4 py-8 sm:px-10 sm:py-16 lg:px-14 lg:py-20 xl:px-20 dark:border-white/5 dark:bg-[#0a0a0c]">
          <div className="mx-auto w-full max-w-[460px]">
            <AuthBreadcrumb
              crumbs={[{ label: "Login" }]}
              className="mb-6 sm:mb-8 lg:mb-10"
            />
            <div>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl text-black dark:text-white">
                Selamat Datang
              </h1>
              <p className="mt-2 text-sm text-black/60 dark:text-white/60">
                Silakan masuk ke akun PIKI Anda.
              </p>
            </div>

            <Suspense fallback={null}>
              <ExpiredSessionBanner />
            </Suspense>

            {authError && (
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
            )}

            <Form {...form}>
              <form
                noValidate
                onSubmit={form.handleSubmit(onSubmit)}
                className={cn("space-y-4", authError ? "mt-6" : "mt-8 sm:mt-10")}
              >
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field, fieldState }) => {
                    const hasError = Boolean(
                      fieldState.error || authError?.isCredentialError,
                    );
                    return (
                      <FormItem className="space-y-2">
                        <FormLabel>Email / Username</FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            placeholder="Masukkan email atau username"
                            autoComplete="username"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="next"
                            disabled={isLoading}
                            aria-invalid={hasError}
                            className={cn(
                              "bg-transparent dark:border-white/20",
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
                      <FormItem className="space-y-2">
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showPassword ? "text" : "password"}
                              placeholder="Masukkan password Anda"
                              autoComplete="current-password"
                              enterKeyHint="done"
                              disabled={isLoading}
                              aria-invalid={hasError}
                              className={cn(
                                "bg-transparent pr-10 dark:border-white/20",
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
                                  ? "Sembunyikan password"
                                  : "Tampilkan password"
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <FormField
                    control={form.control}
                    name="remember"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            disabled={isLoading}
                            className="border-black/50 dark:border-white/50"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-xs font-normal text-black/60 dark:text-white/60 cursor-pointer">
                            Ingat saya
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <Link
                    href="/forgot-password"
                    className={cn(
                      buttonVariants({ variant: "link", size: "sm" }),
                      "px-0",
                    )}
                  >
                    Lupa password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  aria-busy={isLoading}
                  className="w-full cursor-pointer py-5 text-sm font-medium"
                >
                  {isLoading && (
                    <Loader2
                      className="mr-2 size-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {isLoading ? "Memverifikasi akun..." : "Masuk"}
                </Button>
              </form>
            </Form>

            <p className="mt-8 text-center text-sm text-accent-foreground">
              Belum memiliki akun?{" "}
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "link", size: "sm" }),
                  "px-0",
                )}
              >
                Daftar sekarang
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side - Marketing Testimonial and Mockup */}
        <div className="relative flex min-h-[420px] sm:min-h-[550px] lg:min-h-0 flex-col overflow-hidden rounded-2xl lg:rounded-md bg-linear-to-b from-black to-white p-6 text-white dark:to-[#050505] sm:p-10 md:p-12 lg:p-16">
          {/* Background Shader */}
          <div className="absolute inset-0 z-0 pointer-events-none">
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
              className="w-full h-full bg-transparent"
            />
          </div>

          <div className="relative z-10 h-full w-full">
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
