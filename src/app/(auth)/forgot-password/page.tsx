"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await apiFetch<{ message?: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: trimmed }),
      });
      setSubmitted(true);
      toast.success(
        res?.message ||
          "Instruksi pengaturan ulang password telah dikirim ke email Anda.",
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memproses permintaan reset password.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
              Lupa Password
            </h1>
          </div>
        </div>

        {submitted ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl bg-emerald-500/10 p-4 text-emerald-900 dark:text-emerald-300">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div className="space-y-1 text-[13.5px] leading-relaxed">
                <p className="font-semibold">Tautan Reset Terkirim</p>
                <p>
                  Jika email <span className="font-medium">{email.trim()}</span>{" "}
                  terdaftar di sistem PIKI, tautan pengaturan ulang kata sandi
                  telah dikirimkan ke inbox Anda (berlaku 1 jam).
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSubmitted(false)}
                className="h-10 w-full rounded-full bg-dashboard-surface text-[13.5px] font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                Kirim ke Email Lain
              </Button>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Kembali ke Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              Masukkan alamat email yang terdaftar pada akun PIKI Anda. Kami
              akan mengirimkan tautan untuk mengatur ulang kata sandi.
            </p>

            <div className="space-y-2">
              <Label htmlFor="forgot-email" className="text-[13px] font-medium">
                Alamat Email
              </Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  disabled={isSubmitting}
                  className="h-10 rounded-xl border-transparent bg-dashboard-surface pl-10 text-[13.5px] focus-visible:border-primary/40 focus-visible:bg-card focus-visible:ring-0 dark:border-transparent dark:bg-dashboard-surface dark:focus-visible:bg-card"
                />
              </div>
              {errorMsg ? (
                <p role="alert" className="text-xs text-destructive">
                  {errorMsg}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="h-10 w-full rounded-full bg-primary text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {isSubmitting ? "Mengirim..." : "Kirim Tautan Reset"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
