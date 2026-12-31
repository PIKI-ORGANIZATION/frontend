import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { MinimalFooter } from "@/components/ui/minimal-footer";

export default function PublicAnggotaNotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-dashboard-surface text-foreground">
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-card/95 backdrop-blur-sm dark:border-white/[0.06]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 md:h-16 md:px-10">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Image
              src="/logo1.png"
              alt="Logo PIKI"
              width={30}
              height={30}
              className="shrink-0 object-contain"
            />
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                DPP PIKI
              </span>
              <span className="mt-0.5 hidden text-[11px] text-foreground/65 sm:block">
                Verifikasi Keanggotaan
              </span>
            </div>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12 sm:px-6 md:px-10">
        <section
          aria-labelledby="not-found-heading"
          className="w-full max-w-lg rounded-2xl border border-black/[0.04] bg-card p-6 text-center dark:border-transparent sm:p-8"
        >
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-700 dark:text-amber-400">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </div>

          <h1
            id="not-found-heading"
            className="mt-4 text-lg font-semibold tracking-tight text-foreground sm:text-xl"
          >
            Profil Anggota Tidak Ditemukan
          </h1>

          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/70">
            Tautan QR Code yang Anda pindai tidak terdaftar atau keanggotaan
            tersebut masih dalam proses verifikasi oleh pengurus wilayah PIKI.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex min-h-11 sm:min-h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 sm:min-h-10 w-full sm:w-auto items-center justify-center rounded-xl bg-dashboard-surface px-5 text-[13.5px] font-medium text-foreground transition-colors active:scale-[0.99] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Masuk Portal Anggota
            </Link>
          </div>
        </section>
      </main>

      <MinimalFooter />
    </div>
  );
}
