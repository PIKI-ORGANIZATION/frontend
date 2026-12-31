"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { resolveKtaWilayahLabel } from "@/lib/kta-display";
import type { PublicAnggotaProfile } from "@/hooks/api/usePublicAnggota";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://dpp-piki.org";
const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1"
).replace(/\/api\/v1\/?$/, "");

export function resolveProfileImageUrl(src?: string | null): string | null {
  if (!src || !src.trim()) return null;
  const trimmed = src.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("/uploads")) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

// Template 2: Horizontal KTA
const TEMPLATE = {
  id: 2,
  front: "/template-kta/KTA-2 DEPAN.png",
  back: "/template-kta/KTA-2 BELAKANG.png",
  ratio: "aspect-[1.58/1]",
  layout: "horizontal",
};

interface Props {
  anggota: PublicAnggotaProfile;
}

export function PublicKtaCard({ anggota }: Props) {
  const prefersReducedMotion = useReducedMotion();
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liveNotice, setLiveNotice] = useState("");
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const qrUrl = `${APP_URL}/anggota/${anggota.uuid}`;
  const profileImgUrl = resolveProfileImageUrl(anggota.profileImg);
  const wilayah = resolveKtaWilayahLabel({
    kabupatenKotaKtp: anggota.kabupatenKotaKtp,
    kotaDomisili: anggota.kotaDomisili,
    dpc: anggota.registrasi?.dpc,
    cabangNama: anggota.cabang?.namaCabang,
    fallback: "DPP PIKI",
  });

  const toggleFlip = () => {
    setIsFlipped((prev) => {
      const next = !prev;
      setLiveNotice(
        next
          ? "Menampilkan sisi belakang KTA Digital."
          : "Menampilkan sisi depan KTA Digital.",
      );
      return next;
    });
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      toggleFlip();
    } else if (e.key === " ") {
      e.preventDefault();
    }
  };

  const handleCardKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      toggleFlip();
    }
  };

  const handleCopyLink = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/anggota/${anggota.uuid}`
        : qrUrl;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const helper = document.createElement("textarea");
        helper.value = shareUrl;
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }

      setCopied(true);
      setLiveNotice("Tautan verifikasi KTA berhasil disalin.");
      toast.success("Tautan verifikasi KTA disalin.");

      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      toast.error("Gagal menyalin tautan verifikasi.");
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-4 sm:gap-5">
      {/* Live region untuk pembaca layar */}
      <p className="sr-only" role="status" aria-live="polite">
        {liveNotice}
      </p>

      {/* KTA Card */}
      <div className={cn("relative w-full max-w-[520px]", TEMPLATE.ratio)}>
        <AnimatePresence mode="wait">
          <motion.div
            key={isFlipped ? "back" : "front"}
            role="button"
            tabIndex={0}
            aria-pressed={isFlipped}
            aria-label={
              isFlipped
                ? "Sisi belakang KTA Digital: ketuk atau tekan Enter untuk melihat sisi depan"
                : "Sisi depan KTA Digital: ketuk atau tekan Enter untuk melihat sisi belakang"
            }
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotateY: isFlipped ? -90 : 90, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, rotateY: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotateY: isFlipped ? 90 : -90, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : {
                    duration: 0.36,
                    type: "spring",
                    stiffness: 120,
                    damping: 16,
                  }
            }
            className="group absolute inset-0 cursor-pointer overflow-hidden rounded-2xl border border-black/[0.08] shadow-lg transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-white/[0.1]"
            onClick={toggleFlip}
            onKeyDown={handleCardKeyDown}
            onKeyUp={handleCardKeyUp}
          >
            {/* Background */}
            <Image
              src={isFlipped ? TEMPLATE.back : TEMPLATE.front}
              alt={isFlipped ? "KTA PIKI sisi belakang" : "KTA PIKI sisi depan"}
              fill
              className="pointer-events-none z-0 select-none object-cover"
              priority
              crossOrigin="anonymous"
            />

            {/* Hover shine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />

            {/* Flip affordance: tetap terlihat samar di perangkat sentuh */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-2.5 z-20 rounded-full bg-black/40 p-1.5 text-white/90 backdrop-blur-sm opacity-85 transition-opacity sm:right-3 sm:top-3 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
            >
              <RefreshCw className="size-3.5" />
            </div>

            {/* Front data overlay (Horizontal template 2) */}
            {!isFlipped && (
              <div className="absolute inset-0 z-10 flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6 md:px-10 md:pt-8">
                {/* Photo */}
                <div className="relative ml-1 h-[100px] w-[75px] shrink-0 overflow-hidden rounded-md sm:ml-2 sm:h-[115px] sm:w-[90px] sm:rounded-lg md:ml-4 md:h-[130px] md:w-[100px]">
                  {profileImgUrl ? (
                    <Image
                      src={profileImgUrl}
                      alt={anggota.namaLengkap}
                      fill
                      unoptimized
                      className="object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white/20 text-xl font-bold text-white">
                      {anggota.namaLengkap.charAt(0)}
                    </div>
                  )}
                </div>

                {/* Data & QR */}
                <div className="ml-4 flex h-full flex-1 flex-col justify-center pb-2 sm:ml-6 md:ml-8">
                  <div className="flex flex-1 flex-col justify-center">
                    <h3 className="mb-2 line-clamp-2 text-sm font-semibold uppercase leading-tight tracking-wide text-white sm:mb-3 sm:text-base md:mb-4 md:text-lg">
                      {anggota.namaLengkap}
                    </h3>
                    <p className="mb-0.5 text-[5px] uppercase tracking-widest text-[#f6efb0] sm:text-[6px] md:text-[7px]">
                      Nomor Anggota
                    </p>
                    <p className="mb-1.5 font-mono text-[7px] font-bold tracking-widest text-white sm:mb-2 sm:text-[8px] md:mb-3 md:text-[9px]">
                      {anggota.noKta ?? "BELUM ADA NIA"}
                    </p>
                    <p className="mb-0.5 text-[5px] uppercase tracking-widest text-[#f6efb0] sm:text-[6px] md:text-[7px]">
                      Wilayah
                    </p>
                    <p className="mb-1.5 line-clamp-1 text-[7px] font-bold uppercase text-white sm:mb-2 sm:text-[8px] md:mb-3 md:text-[9px]">
                      {wilayah}
                    </p>
                    <p className="mb-0.5 text-[5px] uppercase tracking-widest text-[#f6efb0] sm:text-[6px] md:text-[7px]">
                      Berlaku Hingga
                    </p>
                    <p className="text-[7px] font-bold uppercase tracking-widest text-white sm:text-[8px] md:text-[9px]">
                      31 DESEMBER 2031
                    </p>
                  </div>
                </div>

                {/* QR */}
                <div className="absolute bottom-3 right-4 shrink-0 sm:bottom-4 sm:right-5 md:bottom-4 md:right-6">
                  <div className="rounded-sm bg-white p-0.5 shadow-sm sm:p-1 md:rounded-md">
                    <div className="h-9 w-9 sm:h-12 sm:w-12 md:h-[60px] md:w-[60px]">
                      <QRCodeSVG value={qrUrl} width="100%" height="100%" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Back QR overlay */}
            {isFlipped && (
              <div className="absolute bottom-4 right-4 z-10 rounded-md bg-white p-1 shadow-md sm:bottom-5 sm:right-5 sm:rounded-lg sm:p-1.5 md:bottom-6 md:right-6">
                <div className="h-[50px] w-[50px] sm:h-[60px] sm:w-[60px] md:h-[70px] md:w-[70px]">
                  <QRCodeSVG value={qrUrl} width="100%" height="100%" />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action Buttons */}
      <div className="grid w-full max-w-[520px] grid-cols-1 gap-2.5 sm:flex sm:w-auto sm:max-w-none sm:items-center sm:justify-center sm:gap-3">
        <button
          type="button"
          onClick={toggleFlip}
          aria-pressed={isFlipped}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-black/[0.06] bg-card px-4 text-[13.5px] font-medium text-foreground transition-colors active:scale-[0.99] hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/[0.08] sm:min-h-10 sm:w-auto"
        >
          <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
          <span>{isFlipped ? "Lihat Sisi Depan" : "Balik Kartu"}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-10 sm:w-auto"
        >
          {copied ? (
            <Check className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{copied ? "Tautan Tersalin" : "Salin Tautan Verifikasi"}</span>
        </button>
      </div>
    </div>
  );
}
