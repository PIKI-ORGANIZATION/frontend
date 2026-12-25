"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Home, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { AuthSessionGuard } from "@/components/providers/AuthSessionGuard";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MinimalFooter } from "@/components/ui/minimal-footer";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { logoutSession } from "@/lib/api";
import { hasRole, ROLE_GROUPS } from "@/lib/rbac";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { name: "KTA Digital", href: "/portal" },
  { name: "Profil Saya", href: "/portal/pengaturan" },
] as const;

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const isAdmin = hasRole(user, ROLE_GROUPS.ADMINS);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Tutup menu mobile dengan Escape
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Lewati ke konten utama
      </a>

      {/* Sticky Tonal Header */}
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-card/90 backdrop-blur-md dark:border-transparent">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 md:px-10">
          {/* Brand */}
          <Link
            href="/portal"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Image
              src="/logo1.png"
              width={28}
              height={28}
              alt="Logo PIKI"
              className="shrink-0 object-contain"
            />
            <div className="flex flex-col leading-none">
              <span className="text-[14px] font-semibold tracking-tight text-foreground">
                Portal Anggota
              </span>
              <span className="mt-0.5 hidden text-[10.5px] font-medium text-muted-foreground sm:block">
                PIKI Nasional
              </span>
            </div>
          </Link>

          {/* Desktop Primary Nav (Floating Pill Container) */}
          <nav
            aria-label="Portal anggota"
            className="hidden items-center md:flex"
          >
            <ul className="inline-flex items-center gap-1 rounded-full bg-dashboard-surface p-1">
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
                        "inline-flex h-8 items-center rounded-full px-4 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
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
                className={cn(
                  dashboardPrimaryButtonClass,
                  "inline-flex h-9 items-center px-4 text-[13px]",
                )}
              >
                <LayoutDashboard className="size-3.5" aria-hidden="true" />
                <span>Dashboard Admin</span>
              </Link>
            ) : null}

            <Link
              href="/"
              className={cn(
                dashboardGhostButtonClass,
                "inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px]",
              )}
            >
              <Home className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowLogoutDialog(true)}
              className="h-9 cursor-pointer gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle variant="dropdown" />
            <button
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-controls="portal-mobile-nav"
              aria-label={
                isMobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
              }
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-dashboard-surface text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isMobileMenuOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        <AnimatePresence>
          {isMobileMenuOpen ? (
            <motion.div
              id="portal-mobile-nav"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="border-t border-border/40 bg-card px-5 py-4 md:hidden"
            >
              <nav aria-label="Menu seluler portal" className="space-y-4">
                <ul className="space-y-1">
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
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={cn(
                            "flex h-11 items-center rounded-xl px-3.5 text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground/85 hover:bg-dashboard-surface",
                          )}
                        >
                          {item.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="h-px w-full bg-border/40" />

                <div className="space-y-2">
                  {isAdmin ? (
                    <Link
                      href="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        dashboardPrimaryButtonClass,
                        "flex w-full items-center justify-center",
                      )}
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      <span>Dashboard Admin</span>
                    </Link>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        dashboardGhostButtonClass,
                        "flex items-center justify-center gap-1.5",
                      )}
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
                      className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-destructive/10 px-4 text-[13.5px] font-medium text-destructive transition-colors hover:bg-destructive/15"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Main Content Area */}
      <main
        id="portal-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 outline-none md:px-10 md:py-10"
      >
        {children}
      </main>

      <MinimalFooter />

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
