"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  User,
  LogOut,
  Users,
  LayoutDashboard,
  CheckCircle2,
  CreditCard,
  Search,
} from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { logoutSession } from "@/lib/api";
import { UserPayload } from "@/lib/utils";
import {
  canAccessDashboardPath,
  hasRole,
  isSuperAdmin,
  ROLE_GROUPS,
} from "@/lib/rbac";
import ModalSearchMenu from "./ModalSearcMenu";
import { getSearchableNavItems } from "./dashboard-nav.config";

function AccessDeniedNotice() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const denied = searchParams.get("denied");
  const from = searchParams.get("from");

  useEffect(() => {
    if (denied !== "1") return;
    toast.error("Akses halaman ditolak", {
      description: from
        ? `Akun Anda tidak memiliki izin untuk mengakses ${from}.`
        : "Akun Anda tidak memiliki izin untuk mengakses halaman tersebut.",
    });
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("denied");
    nextParams.delete("from");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
      scroll: false,
    });
  }, [denied, from, pathname, router, searchParams]);

  return null;
}

interface DashboardHeaderProps {
  user?: UserPayload | null;
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const allSearchableItems = useMemo(() => getSearchableNavItems(user), [user]);

  const filteredSearchItems = useMemo(() => {
    if (!searchQuery.trim()) return allSearchableItems;
    const q = searchQuery.toLowerCase();
    return allSearchableItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [allSearchableItems, searchQuery]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchQuery("");
        setIsSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const getRoleDisplay = () => {
    if (!user) return "Administrator";
    if (isSuperAdmin(user)) return "Super Admin (DPP)";
    if (user.tingkat === "DPD") {
      return user.cabang ? user.cabang.trim() : "Admin DPD";
    }
    if (user.tingkat === "DPC") {
      return user.cabang ? user.cabang.trim() : "Admin DPC";
    }
    if (user.roles && user.roles.length > 0) {
      return user.roles[0].replace(/_/g, " ");
    }
    return "Administrator";
  };

  const getInitials = () => {
    if (!user) return "AD";
    if (user.roles?.[0]) return user.roles[0].slice(0, 2).toUpperCase();
    return "PK";
  };

  const handleLogout = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logoutSession();
    toast.success("Anda berhasil keluar dari sistem");
    router.push("/login");
  };

  const getBreadcrumbs = () => {
    if (pathname === "/dashboard") {
      return (
        <BreadcrumbItem>
          <BreadcrumbPage className="font-semibold text-foreground">
            Satu Data PIKI
          </BreadcrumbPage>
        </BreadcrumbItem>
      );
    }

    if (pathname.startsWith("/dashboard/anggota")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              Daftar Anggota
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/verifikasi")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              Verifikasi Pendaftar
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/konten/landing")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              CMS Landing Page
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/berita")) {
      const isNew = pathname.includes("/baru");
      const isEdit = pathname.endsWith("/edit");
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              {isNew
                ? "Tulis Berita Baru"
                : isEdit
                  ? "Sunting Berita"
                  : "CMS Berita"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/galeri")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              CMS Galeri
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/pengurus")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              CMS Data Pengurus
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/faq")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              CMS FAQ
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/program-kerja")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              {isNew
                ? "Tambah Program Kerja"
                : isEdit
                  ? "Sunting Program Kerja"
                  : "CMS Program Kerja"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/agenda")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              {isNew
                ? "Tambah Agenda"
                : isEdit
                  ? "Sunting Agenda"
                  : "CMS Agenda"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/bidang-profesi")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen Konten</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              {isNew
                ? "Tambah Bidang Profesi"
                : isEdit
                  ? "Sunting Bidang Profesi"
                  : "CMS Bidang Profesi"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/wilayah")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              Wilayah &amp; Cabang
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.startsWith("/dashboard/akun")) {
      return (
        <>
          <BreadcrumbItem className="hidden sm:block">
            <span className="text-muted-foreground">Manajemen</span>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold text-foreground">
              Manajemen Akun
            </BreadcrumbPage>
          </BreadcrumbItem>
        </>
      );
    }

    if (pathname.includes("pengaturan")) {
      return (
        <BreadcrumbItem>
          <BreadcrumbPage className="font-semibold text-foreground">
            Pengaturan Profil
          </BreadcrumbPage>
        </BreadcrumbItem>
      );
    }

    return (
      <BreadcrumbItem>
        <BreadcrumbPage className="font-semibold text-foreground capitalize">
          {pathname.split("/").filter(Boolean).pop() || "Overview"}
        </BreadcrumbPage>
      </BreadcrumbItem>
    );
  };

  const canAccessAnggota = canAccessDashboardPath("/dashboard/anggota", user);
  const canAccessVerifikasi = canAccessDashboardPath(
    "/dashboard/verifikasi",
    user,
  );
  const hasMemberRole = hasRole(user, ROLE_GROUPS.USERS);
  const roleDisplay = getRoleDisplay();
  const accountIdentifier = user?.email || user?.username || "-";

  return (
    <>
      <Suspense fallback={null}>
        <AccessDeniedNotice />
      </Suspense>

      <header className="sticky top-3 md:static z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 rounded-2xl bg-dashboard-surface px-4 sm:px-6 transition-colors">
        {/* Left: Sidebar trigger & Dynamic Breadcrumb */}
        <div className="flex items-center gap-3.5 min-w-0">
          <SidebarTrigger className="h-10 w-10 shrink-0 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground dark:border dark:border-border/50 cursor-pointer [&_svg]:size-[18px]" />
          <div className="h-4 w-px bg-border/70 hidden sm:block shrink-0" />
          <Breadcrumb className="text-sm sm:text-[15px] min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden sm:block">
                <BreadcrumbLink
                  href="/dashboard"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Dashboard
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              {getBreadcrumbs()}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right: Quick Search (⌘K), Theme Toggle & Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setSearchQuery("");
              setIsSearchOpen(true);
            }}
            title="Cari fitur / menu (⌘K)"
            aria-label="Cari fitur atau menu (⌘K)"
            className="h-10 w-10 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground dark:border dark:border-border/50 cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </Button>

          <ThemeToggle
            variant="dropdown"
            triggerClassName="h-10 w-10 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground dark:border dark:border-border/50"
          />

          <div className="h-5 w-px bg-border/70 hidden sm:block mx-1" />

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  className="h-12 rounded-full pl-1 pr-1 sm:pr-3 flex items-center gap-3 border-0 hover:bg-card transition-colors cursor-pointer"
                />
              }
            >
              <Avatar className="h-10 w-10 shrink-0">
                <AvatarFallback className="bg-primary/12 text-primary font-semibold text-sm">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col items-start text-left leading-snug max-w-[200px]">
                <span className="text-sm font-semibold text-foreground truncate w-full">
                  {roleDisplay}
                </span>
                <span className="text-xs text-muted-foreground truncate w-full">
                  {accountIdentifier}
                </span>
              </div>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-56 p-1.5 rounded-xl border border-border/80"
            >
              <DropdownMenuLabel className="p-2 font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-xs font-semibold leading-none text-foreground">
                    {roleDisplay}
                  </p>
                  <p className="text-[11px] leading-none text-muted-foreground font-mono truncate">
                    {accountIdentifier}
                  </p>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => router.push("/dashboard")}
                className="cursor-pointer text-xs font-medium py-1.5 rounded-lg"
              >
                <LayoutDashboard className="mr-2 h-4 w-4 text-primary" />
                <span>Dashboard Satu Data</span>
              </DropdownMenuItem>

              {canAccessAnggota && (
                <DropdownMenuItem
                  onClick={() => router.push("/dashboard/anggota")}
                  className="cursor-pointer text-xs font-medium py-1.5 rounded-lg"
                >
                  <Users className="mr-2 h-4 w-4 text-blue-500" />
                  <span>Daftar Anggota</span>
                </DropdownMenuItem>
              )}

              {canAccessVerifikasi && (
                <DropdownMenuItem
                  onClick={() => router.push("/dashboard/verifikasi")}
                  className="cursor-pointer text-xs font-medium py-1.5 rounded-lg"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-500" />
                  <span>Verifikasi Pendaftar</span>
                </DropdownMenuItem>
              )}

              {hasMemberRole && (
                <DropdownMenuItem
                  onClick={() => router.push("/portal")}
                  className="cursor-pointer text-xs font-medium py-1.5 rounded-lg"
                >
                  <CreditCard className="mr-2 h-4 w-4 text-primary" />
                  <span>Portal Anggota &amp; KTA Saya</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={() => router.push("/dashboard/pengaturan")}
                className="cursor-pointer text-xs font-medium py-1.5 rounded-lg"
              >
                <User className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>Pengaturan Akun</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => setShowLogoutDialog(true)}
                variant="destructive"
                className="cursor-pointer text-xs font-medium py-1.5 rounded-lg text-destructive focus:bg-destructive/10"
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Keluar (Log out)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Search Command Palette Overlay */}
      {isSearchOpen && (
        <ModalSearchMenu
          setIsSearchOpen={setIsSearchOpen}
          setSearchQuery={setSearchQuery}
          searchQuery={searchQuery}
          filteredSearchItems={filteredSearchItems}
        />
      )}

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        open={showLogoutDialog}
        onOpenChange={setShowLogoutDialog}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari sistem CMS PIKI? Sesi login Anda akan diakhiri."
        confirmText="Ya, Keluar"
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleLogout}
      />
    </>
  );
}
