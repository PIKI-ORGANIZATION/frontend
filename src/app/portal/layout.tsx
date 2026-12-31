"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CreditCard,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AuthSessionGuard } from "@/components/providers/AuthSessionGuard";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MinimalFooter } from "@/components/ui/minimal-footer";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { logoutSession } from "@/lib/api";
import { isDashboardAdmin } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { name: "KTA Digital", href: "/portal", icon: CreditCard },
  { name: "Profil Saya", href: "/portal/pengaturan", icon: UserRound },
] as const;

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const { user } = useCurrentUser();
  const isAdmin = isDashboardAdmin(user);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Tutup menu mobile dengan Escape dan kembalikan fokus ke tombol pemicu
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logoutSession();
    toast.success("Berhasil keluar dari portal.");
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-dashboard-surface font-sans text-foreground">
      <AuthSessionGuard />
      {/* Skip link aksesibel */}
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Lewati ke konten utama
      </a>

      {/* Sticky Tonal Header (compact h-14 di mobile agar tidak mencuri ruang layar) */}
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-card/95 backdrop-blur-sm dark:border-white/[0.06]">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 md:h-16 md:gap-4 md:px-10">
          {/* Brand */}
          <Link
            href="/portal"
            className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Image
              src="/logo1.png"
              width={28}
              height={28}
              alt="Logo PIKI"
              className="shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col leading-none">
              <span className="truncate text-[14px] font-semibold tracking-tight text-foreground">
                Portal Anggota
              </span>
              <span className="mt-0.5 hidden text-[11px] font-medium text-foreground/65 sm:block">
                PIKI Nasional
              </span>
            </div>
          </Link>

          {/* Desktop Primary Nav (Segmented Rail) */}
          <nav
            aria-label="Portal anggota"
            className="hidden items-center md:flex"
          >
            <ul className="inline-flex items-center gap-1 rounded-xl bg-dashboard-surface p-1">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/portal"
                    ? pathname === "/portal"
                    : pathname.startsWith(item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg px-3.5 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground/70 hover:text-foreground",
                      )}
                    >
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right Actions (Desktop) */}
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle variant="dropdown" />

            {isAdmin ? (
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <LayoutDashboard className="size-3.5" aria-hidden="true" />
                <span>Dashboard Admin</span>
              </Link>
            ) : null}

            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-dashboard-surface px-3.5 text-[13px] font-medium text-foreground/85 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Home
                className="size-3.5 text-foreground/65"
                aria-hidden="true"
              />
              <span>Beranda</span>
            </Link>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowLogoutDialog(true)}
              className="h-9 cursor-pointer gap-1.5 rounded-xl px-3.5 text-[13px] font-medium text-foreground/70 transition-colors hover:bg-destructive/10 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:text-red-300"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </div>

          {/* Mobile Controls (berlabel "Menu" agar tidak menjadi bare hamburger) */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle variant="dropdown" />
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-controls="portal-mobile-nav"
              aria-label={
                isMobileMenuOpen ? "Tutup menu lainnya" : "Buka menu lainnya"
              }
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-dashboard-surface px-3 text-xs font-medium text-foreground transition-colors active:scale-[0.98] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isMobileMenuOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
              <span>{isMobileMenuOpen ? "Tutup" : "Menu"}</span>
            </button>
          </div>
        </div>

        {/* Mobile Secondary Actions Panel */}
        <AnimatePresence>
          {isMobileMenuOpen ? (
            <motion.div
              id="portal-mobile-nav"
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.18,
                ease: "easeOut",
              }}
              className="border-t border-border/45 bg-card px-4 py-4 md:hidden"
            >
              <nav aria-label="Menu seluler portal" className="space-y-3">
                {isAdmin ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    <span>Dashboard Admin</span>
                  </Link>
                ) : null}

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground transition-colors active:scale-[0.99] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Home className="size-4" aria-hidden="true" />
                    <span>Beranda</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setShowLogoutDialog(true);
                    }}
                    className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-destructive/10 px-4 text-[13.5px] font-medium text-red-700 transition-colors active:scale-[0.99] hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-300"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Main Content Area (ruang aman pb-24 & scroll-pb-28 di mobile untuk bottom nav & keyboard) */}
      <main
        id="portal-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 scroll-pb-28 px-4 py-5 pb-24 outline-none sm:px-6 sm:py-7 md:px-10 md:py-10 md:pb-10"
      >
        {children}
      </main>

      {/* Footer Reusable */}
      <div className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <MinimalFooter />
      </div>

      {/* Mobile Bottom Navigation Bar (tujuan utama selalu 1 ketukan ibu jari) */}
      <nav
        aria-label="Navigasi bawah portal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] bg-card/95 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-sm dark:border-white/[0.08] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/portal"
                ? pathname === "/portal"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-primary/10 text-primary dark:bg-blue-500/15 dark:text-blue-300"
                    : "text-foreground/65 hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            aria-expanded={isMobileMenuOpen}
            aria-controls="portal-mobile-nav"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className={cn(
              "flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isMobileMenuOpen
                ? "bg-primary/10 text-primary dark:bg-blue-500/15 dark:text-blue-300"
                : "text-foreground/65 hover:text-foreground",
            )}
          >
            {isMobileMenuOpen ? (
              <X className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <Menu className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </nav>

      <ConfirmDialog
        open={showLogoutDialog}
        onOpenChange={setShowLogoutDialog}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari portal anggota?"
        confirmText="Keluar"
        variant="destructive"
        onConfirm={handleLogout}
      />
    </div>
  );
}
