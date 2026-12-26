"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { Command as CommandPrimitive } from "cmdk";
import { CornerDownLeft, SearchIcon, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isRouteActive } from "./dashboard-nav.config";

export interface SearchMenuItem {
  id: string;
  title: string;
  description?: string;
  url?: string;
  isUnderDevelopment?: boolean;
  icon?: React.ElementType;
  group: string;
}

export interface OriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ModalSearchMenuProps {
  setIsSearchOpen:
    | React.Dispatch<React.SetStateAction<boolean>>
    | ((open: boolean) => void);
  setSearchQuery?:
    | React.Dispatch<React.SetStateAction<string>>
    | ((query: string) => void);
  searchQuery?: string;
  filteredSearchItems: SearchMenuItem[];
  open?: boolean;
  /** Ref tombol Search di header untuk membaca koordinat terbaru saat open/close. */
  triggerRef?: React.RefObject<HTMLElement | null>;
  /** Koordinat rect tombol Search yang ditangkap saat trigger open/toggle. */
  originRect?: OriginRect | null;
  className?: string;
}

interface OriginTransform {
  x: number;
  y: number;
  scale: number;
  borderRadius: number;
}

const CURVED_MENU_EASE = [0.76, 0, 0.24, 1] as const;
const CONTENT_REVEAL_EASE = [0.22, 1, 0.36, 1] as const;
const OPEN_DURATION = 0.75;
const CLOSE_DURATION = 0.65;

const DEFAULT_ORIGIN_TRANSFORM: OriginTransform = {
  x: 0,
  y: -28,
  scale: 0.92,
  borderRadius: 24,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function toOriginRect(el: HTMLElement | null | undefined): OriginRect | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Menghitung vektor delta (x, y), skala awal, dan borderRadius terkompensasi skala
 * dari posisi tujuan modal (center-atas, transformOrigin: 50% 0%) menuju titik
 * pusat lingkaran tombol Search di header.
 */
function computeOriginTransform(
  triggerRect: OriginRect | null,
  dialogRect?: OriginRect | null,
): OriginTransform {
  if (!triggerRect || typeof window === "undefined") {
    return DEFAULT_ORIGIN_TRANSFORM;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const modalWidth = dialogRect?.width || Math.min(640, vw - 32);
  const modalHeight =
    dialogRect?.height || Math.min(528, Math.max(320, Math.round(vh * 0.7)));
  const modalCenterX = dialogRect
    ? dialogRect.left + dialogRect.width / 2
    : vw / 2;
  const modalTop = dialogRect
    ? dialogRect.top
    : vh * (vw >= 640 ? 0.12 : 0.1);

  const triggerCenterX = triggerRect.left + triggerRect.width / 2;
  const triggerCenterY = triggerRect.top + triggerRect.height / 2;

  const scale = clamp(
    Math.min(triggerRect.width / modalWidth, triggerRect.height / modalHeight),
    0.055,
    0.16,
  );

  const visualHeight = modalHeight * scale;
  const x = Math.round((triggerCenterX - modalCenterX) * 10) / 10;
  const y = Math.round((triggerCenterY - visualHeight / 2 - modalTop) * 10) / 10;
  const borderRadius = Math.min(
    Math.round(Math.min(triggerRect.width, triggerRect.height) / (2 * scale)),
    240,
  );

  return { x, y, scale, borderRadius };
}

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

/**
 * Kurva animasi Origin-Anchored Spatial Expansion yang selaras dengan CurvedMenu:
 * - Open (0.75s, [0.76, 0, 0.24, 1]): berangkat dari titik tombol Search di header
 *   sebagai pill kecil, meluncur & membesar halus ke center-atas.
 * - Close (0.65s, [0.76, 0, 0.24, 1]): menyusut & meluncur pulang tepat masuk
 *   kembali ke titik ikon Search.
 */
const SEARCH_MODAL_VARIANTS: Variants = {
  initial: (origin: OriginTransform = DEFAULT_ORIGIN_TRANSFORM) => ({
    x: origin.x,
    y: origin.y,
    scale: origin.scale,
    borderRadius: origin.borderRadius,
    opacity: 0.25,
  }),
  enter: {
    x: 0,
    y: 0,
    scale: 1,
    borderRadius: 16,
    opacity: 1,
    transition: {
      x: { duration: OPEN_DURATION, ease: CURVED_MENU_EASE },
      y: { duration: OPEN_DURATION, ease: CURVED_MENU_EASE },
      scale: { duration: OPEN_DURATION, ease: CURVED_MENU_EASE },
      borderRadius: { duration: OPEN_DURATION, ease: CURVED_MENU_EASE },
      opacity: { duration: 0.16, ease: "easeOut" },
    },
  },
  exit: (origin: OriginTransform = DEFAULT_ORIGIN_TRANSFORM) => ({
    x: origin.x,
    y: origin.y,
    scale: origin.scale,
    borderRadius: origin.borderRadius,
    opacity: 0,
    transition: {
      x: { duration: CLOSE_DURATION, ease: CURVED_MENU_EASE },
      y: { duration: CLOSE_DURATION, ease: CURVED_MENU_EASE },
      scale: { duration: CLOSE_DURATION, ease: CURVED_MENU_EASE },
      borderRadius: { duration: CLOSE_DURATION, ease: CURVED_MENU_EASE },
      opacity: {
        duration: 0.16,
        delay: CLOSE_DURATION - 0.17,
        ease: "easeIn",
      },
    },
  }),
};

const SEARCH_CONTENT_VARIANTS: Variants = {
  initial: { opacity: 0, y: 8 },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.36,
      delay: 0.26,
      ease: CONTENT_REVEAL_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: 4,
    transition: {
      duration: 0.16,
      ease: CURVED_MENU_EASE,
    },
  },
};

const REDUCED_MODAL_VARIANTS: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.01 } },
  exit: { opacity: 0, transition: { duration: 0.01 } },
};

const REDUCED_CONTENT_VARIANTS: Variants = {
  initial: { opacity: 1 },
  enter: { opacity: 1, transition: { duration: 0.01 } },
  exit: { opacity: 1, transition: { duration: 0.01 } },
};

interface SearchResultListProps {
  groupedItems: Record<string, SearchMenuItem[]>;
  pathname: string;
  onSelectItem: (item: SearchMenuItem) => void;
}

function SearchResultList({
  groupedItems,
  pathname,
  onSelectItem,
}: SearchResultListProps) {
  return (
    <>
      {Object.entries(groupedItems).map(([groupName, items]) => (
        <CommandPrimitive.Group
          key={groupName}
          heading={groupName}
          className="overflow-hidden py-1 text-foreground **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-semibold **:[[cmdk-group-heading]]:uppercase **:[[cmdk-group-heading]]:tracking-[0.08em] **:[[cmdk-group-heading]]:text-muted-foreground/75"
        >
          {items.map((item) => {
            const ItemIcon = item.icon;
            const isActive = item.url ? isRouteActive(item.url, pathname) : false;

            return (
              <CommandPrimitive.Item
                key={item.id}
                value={`${item.id} ${item.title} ${item.description || ""} ${item.group}`}
                onSelect={() => onSelectItem(item)}
                className="group/search-item flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-[13.5px] outline-none select-none transition-colors duration-150 data-[selected=true]:bg-dashboard-surface dark:data-[selected=true]:bg-white/[0.06]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {ItemIcon ? (
                    <div
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150",
                        isActive
                          ? "bg-primary/12 text-primary"
                          : "bg-dashboard-surface text-muted-foreground group-data-[selected=true]/search-item:bg-primary/12 group-data-[selected=true]/search-item:text-primary",
                      )}
                    >
                      <ItemIcon className="size-4" aria-hidden="true" />
                    </div>
                  ) : null}

                  <div className="flex min-w-0 flex-col">
                    <span
                      className={cn(
                        "truncate text-[13.5px] font-medium transition-colors duration-150",
                        isActive ? "text-primary" : "text-foreground",
                      )}
                    >
                      {item.title}
                    </span>
                    {item.description ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-primary"
                      />
                      Aktif
                    </span>
                  ) : null}

                  <span
                    aria-hidden="true"
                    className="flex size-6 items-center justify-center rounded-md bg-card text-muted-foreground opacity-0 transition-opacity duration-150 group-data-[selected=true]/search-item:opacity-100"
                  >
                    <CornerDownLeft className="size-3.5" />
                  </span>
                </div>
              </CommandPrimitive.Item>
            );
          })}
        </CommandPrimitive.Group>
      ))}
    </>
  );
}

export default function ModalSearchMenu({
  setIsSearchOpen,
  setSearchQuery,
  searchQuery = "",
  filteredSearchItems,
  open = true,
  triggerRef,
  originRect = null,
  className,
}: ModalSearchMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isClient = useIsClient();
  const prefersReducedMotion = useReducedMotion();
  const titleId = useId();

  const [internalQuery, setInternalQuery] = useState(searchQuery);
  const [exitSnapshot, setExitSnapshot] = useState<{
    forOriginRect: OriginRect | null;
    transform: OriginTransform;
  } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const query = setSearchQuery ? searchQuery : internalQuery;

  const openOrigin = useMemo(
    () => computeOriginTransform(originRect),
    [originRect],
  );
  // Hanya gunakan exitSnapshot milik sesi buka yang sama agar tidak pernah stale saat toggle ⌘K
  const validExitOrigin =
    exitSnapshot && exitSnapshot.forOriginRect === originRect
      ? exitSnapshot.transform
      : null;
  const activeOrigin = open ? openOrigin : (validExitOrigin ?? openOrigin);

  const handleQueryChange = (val: string) => {
    if (setSearchQuery) {
      setSearchQuery(val);
    } else {
      setInternalQuery(val);
    }
  };

  const handleClose = useCallback(() => {
    const freshTriggerRect = toOriginRect(triggerRef?.current) ?? originRect;
    const freshDialogRect = toOriginRect(dialogRef.current);
    setExitSnapshot({
      forOriginRect: originRect,
      transform: computeOriginTransform(freshTriggerRect, freshDialogRect),
    });
    setIsSearchOpen(false);
  }, [originRect, setIsSearchOpen, triggerRef]);

  const handleSelect = useCallback(
    (item: SearchMenuItem) => {
      handleClose();
      if (item.isUnderDevelopment || !item.url) {
        toast.info(`Modul ${item.title} sedang dalam tahap pengembangan`, {
          description:
            "Fitur ini akan segera tersedia pada pembaruan sistem berikutnya.",
        });
        return;
      }
      router.push(item.url);
    },
    [handleClose, router],
  );

  // Kunci scroll halaman latar belakang & auto-fokus input saat modal terbuka
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 120);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Tutup dengan tombol Escape (tetap menghitung koordinat tombol Search terbaru)
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  // Kelompokkan item berdasarkan grup navigasi
  const groupedItems = useMemo(() => {
    const groups: Record<string, SearchMenuItem[]> = {};
    filteredSearchItems.forEach((item) => {
      const g = item.group || "Menu Navigasi";
      if (!groups[g]) {
        groups[g] = [];
      }
      groups[g].push(item);
    });
    return groups;
  }, [filteredSearchItems]);

  if (!isClient) return null;

  const isSearching = query.trim().length > 0;

  return createPortal(
    <>
      {/* Overlay Backdrop — sinkron dengan kurva CurvedMenu */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="dashboard-search-backdrop"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: {
                duration: prefersReducedMotion ? 0.01 : 0.7,
                ease: CURVED_MENU_EASE,
              },
            }}
            exit={{
              opacity: 0,
              transition: {
                duration: prefersReducedMotion ? 0.01 : 0.55,
                ease: CURVED_MENU_EASE,
              },
            }}
            onClick={handleClose}
            aria-hidden="true"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm overscroll-contain"
          />
        )}
      </AnimatePresence>

      {/* Panel Command Palette — langsung menjadi direct child AnimatePresence agar custom exit selalu fresh */}
      <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]">
        <AnimatePresence custom={activeOrigin}>
          {open && (
            <motion.div
              key="dashboard-search-dialog"
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              custom={activeOrigin}
              initial="initial"
              animate="enter"
              exit="exit"
              variants={
                prefersReducedMotion
                  ? REDUCED_MODAL_VARIANTS
                  : SEARCH_MODAL_VARIANTS
              }
              style={{ transformOrigin: "50% 0%" }}
              data-lenis-prevent
              data-lenis-prevent-wheel
              data-lenis-prevent-touch
              className={cn(
                "pointer-events-auto relative w-full max-w-[640px] overflow-hidden rounded-2xl bg-card text-card-foreground shadow-[0_24px_64px_-16px_rgba(0,0,0,0.22)] ring-1 ring-black/[0.06] outline-none will-change-transform dark:ring-white/[0.07] dark:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.75)]",
                className,
              )}
            >
              <h2 id={titleId} className="sr-only">
                Pencarian Menu &amp; Modul
              </h2>

              <motion.div
                variants={
                  prefersReducedMotion
                    ? REDUCED_CONTENT_VARIANTS
                    : SEARCH_CONTENT_VARIANTS
                }
              >
                <CommandPrimitive
                  shouldFilter={false}
                  loop
                  className="flex w-full flex-col bg-transparent"
                >
              {/* Header Input Pencarian (Recessed Tonal Surface) */}
              <div className="p-3 pb-2">
                <div className="flex h-12 items-center gap-3 rounded-xl bg-dashboard-surface px-3.5 transition-colors">
                  <SearchIcon
                    className="size-[18px] shrink-0 text-muted-foreground/80"
                    aria-hidden="true"
                  />
                  <CommandPrimitive.Input
                    ref={inputRef}
                    value={query}
                    onValueChange={handleQueryChange}
                    placeholder="Cari modul, menu, atau fitur..."
                    className="flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground/75"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleQueryChange("");
                        inputRef.current?.focus();
                      }}
                      className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-card text-muted-foreground transition-colors hover:text-foreground"
                      title="Bersihkan pencarian"
                      aria-label="Bersihkan pencarian"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="hidden sm:inline-flex shrink-0 cursor-pointer items-center rounded-lg bg-card px-2 py-1 font-mono text-[10.5px] font-medium text-muted-foreground transition-colors hover:text-foreground select-none"
                    aria-label="Tutup pencarian (ESC)"
                  >
                    ESC
                  </button>
                </div>
              </div>

              {/* Daftar Hasil Pencarian */}
              <CommandPrimitive.List
                data-lenis-prevent
                data-lenis-prevent-wheel
                data-lenis-prevent-touch
                className="no-scrollbar max-h-[min(420px,56vh)] overflow-y-auto overscroll-contain px-2.5 pb-2.5 pt-0.5 outline-none"
              >
                {filteredSearchItems.length === 0 ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center px-6 py-8 text-center">
                    <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-dashboard-surface text-muted-foreground">
                      <SearchIcon className="size-5 opacity-70" aria-hidden="true" />
                    </div>
                    <p className="text-[13.5px] font-medium text-foreground">
                      Menu tidak ditemukan
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                      Tidak ada modul atau fitur yang cocok untuk{" "}
                      <span className="font-medium text-foreground">
                        &ldquo;{query}&rdquo;
                      </span>
                      .
                    </p>
                    {isSearching ? (
                      <Button
                        type="button"
                        onClick={() => {
                          handleQueryChange("");
                          inputRef.current?.focus();
                        }}
                        variant="ghost"
                        size="sm"
                        className="mt-4 h-8 cursor-pointer rounded-full bg-dashboard-surface px-4 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        Reset pencarian
                      </Button>
                    ) : null}
                  </div>
                    ) : (
                      <SearchResultList
                        groupedItems={groupedItems}
                        pathname={pathname}
                        onSelectItem={handleSelect}
                      />
                    )}
              </CommandPrimitive.List>

              {/* Footer Bar Petunjuk Pintas (Tonal Surface) */}
              <div className="flex items-center justify-between bg-dashboard-surface/75 px-4 py-2.5 text-[11.5px] text-muted-foreground">
                <div className="flex items-center gap-3.5">
                  <span className="flex items-center gap-1.5">
                    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-card px-1 font-mono text-[10.5px] font-medium text-foreground/75">
                      ↑
                    </kbd>
                    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-card px-1 font-mono text-[10.5px] font-medium text-foreground/75">
                      ↓
                    </kbd>
                    <span className="hidden sm:inline">Navigasi</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-card px-1.5 font-mono text-[10.5px] font-medium text-foreground/75">
                      ↵
                    </kbd>
                    <span className="hidden sm:inline">Buka</span>
                  </span>
                </div>
                <span className="tabular-nums">
                  {isSearching
                    ? `${filteredSearchItems.length} hasil ditemukan`
                    : `${filteredSearchItems.length} menu tersedia`}
                </span>
              </div>
                </CommandPrimitive>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>,
    document.body,
  );
}
