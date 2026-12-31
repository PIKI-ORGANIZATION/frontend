"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authorizedFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

function resolveProfileImageUrl(src?: string | null): string | null {
  if (!src || typeof src !== "string") return null;
  const trimmed = src.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "";
  if (trimmed.startsWith("/uploads")) {
    return `${baseUrl}${trimmed}`;
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  return null;
}

interface DigitalKTAProps {
  namaLengkap?: string;
  nomorAnggota?: string;
  cabang?: string;
  profileImg?: string;
  uuid?: string;
}

const TEMPLATES = [
  {
    id: 1,
    name: "Vertikal",
    fullName: "KTA 1 (Vertikal)",
    ratio: "aspect-[0.63/1]",
    front: "/template-kta/KTA-1 DEPAN.png",
    back: "/template-kta/KTA-1 BELAKANG.png",
    layout: "vertical",
  },
  {
    id: 2,
    name: "Horizontal 1",
    fullName: "KTA 2 (Horizontal)",
    ratio: "aspect-[1.58/1]",
    front: "/template-kta/KTA-2 DEPAN.png",
    back: "/template-kta/KTA-2 BELAKANG.png",
    layout: "horizontal",
  },
  {
    id: 3,
    name: "Horizontal 2",
    fullName: "KTA 3 (Horizontal)",
    ratio: "aspect-[1.58/1]",
    front: "/template-kta/KTA-3 DEPAN.png",
    back: "/template-kta/KTA-3 BELAKANG.png",
    layout: "horizontal",
  },
];

export default function DigitalKTA({
  namaLengkap = "Anggota PIKI",
  nomorAnggota = "Belum Ada",
  cabang = "Belum Terdaftar",
  profileImg,
  uuid = "preview",
}: DigitalKTAProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [flipNotice, setFlipNotice] = useState("");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prefersReducedMotion = useReducedMotion();

  const activeTemplate = TEMPLATES[currentIndex];

  const handleSelectTemplate = (index: number) => {
    setIsFlipped(false);
    setFlipNotice("");
    setCurrentIndex(index);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % TEMPLATES.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + TEMPLATES.length) % TEMPLATES.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TEMPLATES.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      handleSelectTemplate(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleNext = () => {
    setIsFlipped(false);
    setFlipNotice("");
    setCurrentIndex((prev) => (prev + 1) % TEMPLATES.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setFlipNotice("");
    setCurrentIndex((prev) => (prev - 1 + TEMPLATES.length) % TEMPLATES.length);
  };

  const handleToggleFlip = () => {
    setIsFlipped((prev) => {
      const next = !prev;
      setFlipNotice(
        next
          ? "Sisi belakang KTA ditampilkan."
          : "Sisi depan KTA ditampilkan.",
      );
      return next;
    });
  };

  const qrUrl = `${process.env.NEXT_PUBLIC_APP_URL}/anggota/${uuid}`;
  const safeProfileImg = resolveProfileImageUrl(profileImg);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);

      const res = await authorizedFetch(
        `/kta/download?template=${activeTemplate.id}`,
        { method: "GET" },
      );

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(
          errBody?.message ||
            "Gagal mengunduh KTA. Pastikan profil dan KTA Anda sudah aktif.",
        );
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `KTA_PIKI_${namaLengkap.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setIsDownloaded(true);
      toast.success("KTA Digital berhasil diunduh");
      setTimeout(() => setIsDownloaded(false), 3000);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal mengunduh KTA. Pastikan profil Anda sudah lengkap.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // Render konten dinamis berdasarkan layout (Vertical vs Horizontal)
  const renderDynamicContent = () => {
    if (activeTemplate.layout === "vertical") {
      return (
        <div className="absolute inset-0 top-[20%] sm:top-[22%] md:top-[24%] flex flex-col items-center z-10 w-full px-5 sm:px-6 pb-4 sm:pb-6">
          {/* Photo */}
          <div className="w-[100px] h-[120px] sm:w-[120px] sm:h-[140px] md:w-[135px] md:h-[155px] rounded-lg overflow-hidden relative shrink-0 mx-auto">
            {safeProfileImg ? (
              <Image
                src={safeProfileImg}
                alt={namaLengkap}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="absolute"></div>
            )}
          </div>

          {/* Data */}
          <div className="w-full flex flex-col justify-end text-left mt-4 sm:mt-6 md:mt-8">
            <h3 className="text-white text-lg sm:text-xl md:text-2xl font-semibold uppercase tracking-wide leading-tight text-center mb-3 sm:mb-4 line-clamp-2">
              {namaLengkap}
            </h3>

            <div className="flex justify-between w-full px-2 sm:px-4 mt-1 sm:mt-2">
              <div className="flex flex-col">
                <p className="text-[#f6efb0] text-[9px] sm:text-[10px] md:text-[12px] font-sans tracking-widest mb-0.5 sm:mb-1 uppercase">
                  Nomor Anggota
                </p>
                <p className="text-white text-[11px] sm:text-[12px] md:text-[14px] font-sans font-bold tracking-widest">
                  {nomorAnggota}
                </p>
              </div>
              <div className="flex flex-col text-right">
                <p className="text-[#f6efb0] text-[9px] sm:text-[10px] md:text-[12px] font-sans tracking-widest mb-0.5 sm:mb-1 uppercase">
                  Berlaku Hingga
                </p>
                <p className="text-white text-[11px] sm:text-[12px] md:text-[14px] font-sans uppercase font-bold tracking-widest mt-0.5 sm:mt-1">
                  31 DESEMBER 2031
                </p>
              </div>
            </div>

            <div className="flex flex-col mt-2 sm:mt-3 px-2 sm:px-4">
              <p className="text-[#f6efb0] text-[9px] sm:text-[10px] md:text-[12px] font-sans tracking-widest mb-0.5 sm:mb-1 uppercase">
                Wilayah
              </p>
              <p className="text-white text-[11px] sm:text-[12px] md:text-[14px] uppercase font-sans font-bold tracking-wide line-clamp-1">
                {cabang}
              </p>
            </div>
          </div>

          {/* QR */}
          <div className="absolute bottom-16 sm:bottom-20 md:bottom-24 left-1/2 -translate-x-1/2 bg-white p-1 rounded-sm md:rounded-md shadow-md">
            <div className="w-[70px] h-[70px] sm:w-[85px] sm:h-[85px] md:w-[100px] md:h-[100px]">
              <QRCodeSVG value={qrUrl} width="100%" height="100%" />
            </div>
          </div>
        </div>
      );
    } else {
      return (
        <div className="absolute inset-0 flex items-center justify-between px-5 sm:px-8 md:px-10 pt-5 sm:pt-6 md:pt-8 z-10">
          {/* Photo */}
          <div className="w-[75px] h-[100px] sm:w-[90px] sm:h-[115px] md:w-[100px] md:h-[130px] ml-1 sm:ml-2 md:ml-4 shrink-0 rounded-md sm:rounded-lg relative overflow-hidden">
            {safeProfileImg ? (
              <Image
                src={safeProfileImg}
                alt={namaLengkap}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className=""></div>
            )}
          </div>

          {/* Data & QR */}
          <div className="flex-1 ml-4 sm:ml-6 md:ml-8 flex flex-col justify-center h-full pb-2">
            <div className="flex-1 flex flex-col justify-center">
              <h3 className="text-white text-sm sm:text-base md:text-lg font-semibold uppercase tracking-wide mb-2 sm:mb-3 md:mb-4 line-clamp-2 leading-tight">
                {namaLengkap}
              </h3>

              <p className="text-[#f6efb0] text-[5px] sm:text-[6px] md:text-[7px] uppercase tracking-widest mb-0.5">
                Nomor Anggota
              </p>
              <p className="text-white text-[7px] sm:text-[8px] md:text-[9px] font-mono tracking-widest font-bold mb-1.5 sm:mb-2 md:mb-3">
                {nomorAnggota}
              </p>

              <p className="text-[#f6efb0] text-[5px] sm:text-[6px] md:text-[7px] uppercase tracking-widest mb-0.5">
                Wilayah
              </p>
              <p className="text-white text-[7px] sm:text-[8px] md:text-[9px] uppercase font-bold line-clamp-1 mb-1.5 sm:mb-2 md:mb-3">
                {cabang}
              </p>

              <p className="text-[#f6efb0] text-[5px] sm:text-[6px] md:text-[7px] uppercase tracking-widest mb-0.5">
                Berlaku Hingga
              </p>
              <p className="text-white text-[7px] sm:text-[8px] md:text-[9px] uppercase font-bold tracking-widest">
                31 DESEMBER 2031
              </p>
            </div>

            <div className="absolute bottom-3 sm:bottom-4 md:bottom-4 right-4 sm:right-5 md:right-6 shrink-0 self-end">
              <div className="bg-white p-0.5 sm:p-1 rounded-sm md:rounded-md shadow-sm">
                <div className="w-9 h-9 sm:w-12 sm:h-12 md:w-[60px] md:h-[60px]">
                  <QRCodeSVG value={qrUrl} width="100%" height="100%" />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-150 flex-col items-center gap-4 sm:gap-6">
      {/* Controls: Mobile 3-col full-width tablist (tanpa pecah baris di 360px), Desktop dengan Prev/Next */}
      <div className="flex w-full items-center justify-between gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handlePrev}
          aria-label="Desain kartu sebelumnya"
          className="hidden sm:inline-flex min-h-9 min-w-9 size-9 shrink-0 cursor-pointer rounded-xl bg-card text-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>

        <div
          role="tablist"
          aria-label="Pilih desain KTA Digital"
          className="grid w-full grid-cols-3 gap-1 rounded-xl bg-card p-1 sm:inline-flex sm:w-auto sm:items-center"
        >
          {TEMPLATES.map((tpl, index) => {
            const selected = index === currentIndex;
            return (
              <button
                key={tpl.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => handleSelectTemplate(index)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={cn(
                  "min-h-11 sm:min-h-8 cursor-pointer truncate rounded-lg px-2 py-1.5 text-center text-xs font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3.5 sm:text-[13px]",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:text-foreground",
                )}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleNext}
          aria-label="Desain kartu berikutnya"
          className="hidden sm:inline-flex min-h-9 min-w-9 size-9 shrink-0 cursor-pointer rounded-xl bg-card text-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {/* KTA Card Display with Accessible Flip & Reduced-Motion Support */}
      <div className="relative flex w-full justify-center perspective-[1000px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTemplate.id}-${isFlipped ? "back" : "front"}`}
            role="button"
            tabIndex={0}
            aria-pressed={isFlipped}
            aria-label={`${activeTemplate.fullName}: ${isFlipped ? "Sisi belakang. Tekan untuk melihat sisi depan" : "Sisi depan. Tekan untuk membalik kartu"}`}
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
                ? { duration: 0.15 }
                : {
                    duration: 0.4,
                    type: "spring",
                    stiffness: 110,
                    damping: 16,
                  }
            }
            className={cn(
              "group relative w-full max-w-[480px] cursor-pointer overflow-hidden rounded-2xl shadow-lg outline-none transition-transform active:scale-[0.99] transform-style-3d focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:shadow-black/50",
              activeTemplate.ratio,
            )}
            onClick={handleToggleFlip}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleToggleFlip();
              } else if (e.key === " ") {
                e.preventDefault();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " ") {
                handleToggleFlip();
              }
            }}
          >
            {/* Background Image Layer */}
            <Image
              src={isFlipped ? activeTemplate.back : activeTemplate.front}
              alt=""
              fill
              className="pointer-events-none z-0 select-none object-cover"
              priority
            />

            {/* Dynamic Data Overlay (Hanya tampil di Depan) */}
            {!isFlipped && renderDynamicContent()}

            {/* QR Code Overlay (Khusus Belakang) */}
            {isFlipped && (
              <div
                className={cn(
                  "absolute z-10 flex flex-col items-center justify-center rounded-md bg-white p-1 shadow-md sm:rounded-lg sm:p-1.5",
                  activeTemplate.layout === "vertical"
                    ? "bottom-[100px] left-1/2 -translate-x-1/2 sm:bottom-[115px] md:bottom-[130px]"
                    : activeTemplate.id === 3
                      ? "bottom-4 left-4 sm:bottom-5 sm:left-5 md:bottom-6 md:left-6"
                      : "bottom-4 right-4 sm:bottom-5 sm:right-5 md:bottom-6 md:right-6",
                )}
              >
                <div
                  className={cn(
                    activeTemplate.layout === "vertical"
                      ? "h-[80px] w-[80px] sm:h-[95px] sm:w-[95px] md:h-[110px] md:w-[110px]"
                      : "h-[50px] w-[50px] sm:h-[60px] sm:w-[60px] md:h-[70px] md:w-[70px]",
                  )}
                >
                  <QRCodeSVG value={qrUrl} width="100%" height="100%" />
                </div>
              </div>
            )}

            {/* Shine Effect Hover */}
            <div className="pointer-events-none absolute inset-0 z-20 bg-linear-to-tr from-white/0 via-white/10 to-white/0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

            {/* Indicator Click/Tap to flip (tampil halus di touchscreen, hover-reveal di desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-black/45 p-1.5 text-white/90 opacity-85 backdrop-blur-xs transition-opacity sm:right-4 sm:top-4 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <RefreshCw className="size-3.5 sm:size-4" />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action Buttons (full-width stacked di ponsel, berdampingan di sm+) */}
      <div className="grid w-full grid-cols-1 gap-2.5 pt-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={handleToggleFlip}
          className="min-h-11 sm:min-h-10 w-full cursor-pointer justify-center gap-2 rounded-xl bg-card px-5 text-[13.5px] font-medium text-foreground transition-colors active:scale-[0.99] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          <span>{isFlipped ? "Lihat Sisi Depan" : "Balik Kartu"}</span>
        </Button>

        <Button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading || isDownloaded}
          className={cn(
            "min-h-11 sm:min-h-10 w-full cursor-pointer justify-center gap-2 rounded-xl bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:min-w-[180px]",
            isDownloaded && "bg-emerald-600 text-white hover:bg-emerald-600",
          )}
        >
          {isDownloading ? (
            <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
          ) : isDownloaded ? (
            <CheckCircle2 className="size-4" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          <span>
            {isDownloading
              ? "Menyiapkan PDF..."
              : isDownloaded
                ? "Berhasil Diunduh"
                : "Unduh KTA (PDF)"}
          </span>
        </Button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {isDownloading
          ? "Sedang menyiapkan berkas PDF KTA Digital..."
          : isDownloaded
            ? "Berkas PDF KTA Digital berhasil diunduh."
            : flipNotice}
      </span>
    </div>
  );
}
