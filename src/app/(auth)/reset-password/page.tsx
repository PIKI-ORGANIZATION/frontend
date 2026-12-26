"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErrorMsg("Token reset password tidak ditemukan atau tidak valid.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await apiFetch<{ message?: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setIsSuccess(true);
      toast.success(res?.message || "Kata sandi berhasil diperbarui.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengatur ulang kata sandi. Token mungkin sudah kedaluwarsa.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-amber-500/10 p-4 text-amber-900 dark:text-amber-300">
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1 text-[13.5px] leading-relaxed">
            <p className="font-semibold">Tautan Tidak Valid</p>
            <p>
              Token reset password tidak ditemukan pada tautan ini. Silakan
              ajukan permintaan lupa password kembali.
            </p>
          </div>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Minta Tautan Reset Baru
        </Link>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-emerald-500/10 p-4 text-emerald-900 dark:text-emerald-300">
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <div className="space-y-1 text-[13.5px] leading-relaxed">
            <p className="font-semibold">Kata Sandi Diperbarui</p>
            <p>
              Kata sandi akun Anda berhasil diubah dan seluruh sesi lama telah
              dicabut. Silakan masuk kembali dengan kata sandi baru Anda.
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Masuk Sekarang
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        Buat kata sandi baru minimal 8 karakter untuk mengamankan kembali akun
        PIKI Anda.
      </p>

      <div className="space-y-2">
        <Label htmlFor="reset-password" className="text-[13px] font-medium">
          Kata Sandi Baru
        </Label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="reset-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            disabled={isSubmitting}
            className="h-10 rounded-xl border-transparent bg-dashboard-surface pl-10 pr-10 text-[13.5px] focus-visible:border-primary/40 focus-visible:bg-card focus-visible:ring-0 dark:border-transparent dark:bg-dashboard-surface dark:focus-visible:bg-card"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reset-confirm" className="text-[13px] font-medium">
          Konfirmasi Kata Sandi Baru
        </Label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="reset-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            disabled={isSubmitting}
            className="h-10 rounded-xl border-transparent bg-dashboard-surface pl-10 text-[13.5px] focus-visible:border-primary/40 focus-visible:bg-card focus-visible:ring-0 dark:border-transparent dark:bg-dashboard-surface dark:focus-visible:bg-card"
          />
        </div>
      </div>

      {errorMsg ? (
        <p role="alert" className="text-xs text-destructive">
          {errorMsg}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="mt-1 h-10 w-full rounded-full bg-primary text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
      >
        {isSubmitting ? (
          <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        ) : null}
        {isSubmitting ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-dashboard-surface px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-black/[0.04] bg-card p-7 dark:border-transparent sm:p-9">
        <Link
          href="/login"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Kembali ke halaman masuk</span>
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <Image
            src="/logo1.png"
            alt="PIKI"
            width={36}
            height={36}
            className="shrink-0 object-contain"
          />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              DPP PIKI
            </p>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Atur Ulang Password
            </h1>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              Memuat halaman...
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
