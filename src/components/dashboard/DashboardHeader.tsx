"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { logoutSession } from "@/lib/api";
import { cn, UserPayload } from "@/lib/utils";
import {
  canAccessDashboardPath,
  hasRole,
  isSuperAdmin,
  ROLE_GROUPS,
} from "@/lib/rbac";
import ModalSearchMenu, { type OriginRect } from "./ModalSearcMenu";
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

const emptySubscribe = () => () => {};

function useIsMacOS() {
  return useSyncExternalStore(
    emptySubscribe,
    () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent),
    () => true,
  );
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
  const [searchOriginRect, setSearchOriginRect] = useState<OriginRect | null>(
    null,
  );
  const searchTriggerRef = useRef<HTMLSpanElement>(null);
  const isMacOS = useIsMacOS();

  const captureSearchOrigin = useCallback(() => {
    const rect = searchTriggerRef.current?.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;
    setSearchOriginRect({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
  }, []);

  const openSearchModal = useCallback(() => {
    captureSearchOrigin();
    setSearchQuery("");
    setIsSearchOpen(true);
  }, [captureSearchOrigin]);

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

  // Global Cmd+K / Ctrl+K shortcut for Command Palette (selalu dari titik ikon Search)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        captureSearchOrigin();
        if (isSearchOpen) {
          setIsSearchOpen(false);
        } else {
          setSearchQuery("");
          setIsSearchOpen(true);
        }
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [captureSearchOrigin, isSearchOpen]);

  const primaryAdminRole =
    user?.roles?.find(
      (r) => !["USER", "MEMBER"].includes(r.toUpperCase()),
    ) ?? user?.roles?.[0];

  const getRoleDisplay = () => {
    if (!user) return "Administrator";
    if (isSuperAdmin(user)) return "Super Admin (DPP)";
    if (user.tingkat === "DPD") {
      return user.cabang ? user.cabang.trim() : "Admin DPD";
    }
    if (user.tingkat === "DPC") {
      return user.cabang ? user.cabang.trim() : "Admin DPC";
    }
    if (primaryAdminRole) {
      return primaryAdminRole
        .toLowerCase()
        .split(/[_\s-]+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(" ");
    }
    return "Administrator";
  };

  const getInitials = () => {
    if (!user) return "AD";
    const source = user.username || primaryAdminRole || "PK";
    const parts = source.trim().split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  };

  const handleLogout = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logoutSession();
    toast.success("Anda berhasil keluar dari sistem");
    router.push("/login");
  };

  const getBreadcrumbs = () => {
    const renderGroupCrumb = (
      groupLabel: string,
      pageLabel: string,
      parentHref?: string,
      subLabel?: string,
    ) => (
      <>
        <BreadcrumbItem className="hidden lg:block shrink-0">
          <span className="text-muted-foreground whitespace-nowrap">
            {groupLabel}
          </span>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="hidden lg:block shrink-0" />
        {subLabel && parentHref ? (
          <>
            <BreadcrumbItem className="hidden md:block shrink-0">
              <BreadcrumbLink
                href={parentHref}
                className="text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
              >
                {pageLabel}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block shrink-0" />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="font-semibold text-foreground truncate">
                {subLabel}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </>
        ) : (
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="font-semibold text-foreground truncate">
              {pageLabel}
            </BreadcrumbPage>
          </BreadcrumbItem>
        )}
      </>
    );

    if (pathname === "/dashboard") {
      return (
        <BreadcrumbItem>
          <BreadcrumbPage className="font-semibold text-foreground">
            Satu Data
          </BreadcrumbPage>
        </BreadcrumbItem>
      );
    }

    if (pathname.startsWith("/dashboard/anggota")) {
      const isImport = pathname.startsWith("/dashboard/anggota/import");
      return renderGroupCrumb(
        "Keanggotaan",
        "Anggota",
        isImport ? "/dashboard/anggota" : undefined,
        isImport ? "Import Massal" : undefined,
      );
    }

    if (pathname.startsWith("/dashboard/verifikasi")) {
      return renderGroupCrumb("Keanggotaan", "Verifikasi Pendaftar");
    }

    if (pathname.startsWith("/dashboard/pengurus")) {
      return renderGroupCrumb("Keanggotaan", "Kepengurusan");
    }

    if (pathname.startsWith("/dashboard/berita")) {
      const isNew = pathname.includes("/baru");
      const isEdit = pathname.endsWith("/edit");
      return renderGroupCrumb(
        "Publikasi",
        "Berita",
        "/dashboard/berita",
        isNew ? "Tulis Berita Baru" : isEdit ? "Sunting Berita" : undefined,
      );
    }

    if (pathname.startsWith("/dashboard/program-kerja")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return renderGroupCrumb(
        "Publikasi",
        "Program Kerja",
        "/dashboard/program-kerja",
        isNew
          ? "Tambah Program Kerja"
          : isEdit
            ? "Sunting Program Kerja"
            : undefined,
      );
    }

    if (pathname.startsWith("/dashboard/agenda")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return renderGroupCrumb(
        "Publikasi",
        "Agenda",
        "/dashboard/agenda",
        isNew ? "Tambah Agenda" : isEdit ? "Sunting Agenda" : undefined,
      );
    }

    if (pathname.startsWith("/dashboard/galeri")) {
      return renderGroupCrumb("Publikasi", "Galeri");
    }

    if (pathname.startsWith("/dashboard/konten/landing")) {
      return renderGroupCrumb("Publikasi", "Halaman Beranda");
    }

    if (pathname.startsWith("/dashboard/faq")) {
      return renderGroupCrumb("Publikasi", "FAQ");
    }

    if (pathname.startsWith("/dashboard/wilayah")) {
      return renderGroupCrumb("Master & Akses", "Wilayah & Cabang");
    }

    if (pathname.startsWith("/dashboard/bidang-profesi")) {
      const isNew = pathname.includes("/baru") || pathname.includes("/create");
      const isEdit = pathname.endsWith("/edit");
      return renderGroupCrumb(
        "Master & Akses",
        "Bidang Profesi",
        "/dashboard/bidang-profesi",
        isNew
          ? "Tambah Bidang Profesi"
          : isEdit
            ? "Sunting Bidang Profesi"
            : undefined,
      );
    }

    if (pathname.startsWith("/dashboard/akun")) {
      return renderGroupCrumb("Master & Akses", "Akun Admin");
    }

    if (pathname.startsWith("/dashboard/role")) {
      return renderGroupCrumb("Master & Akses", "Role & Hak Akses");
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
          {pathname.split("/").filter(Boolean).pop() || "Utama"}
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

      <header className="sticky top-3 md:static z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 rounded-2xl bg-dashboard-surface px-4 sm:px-6 transition-colors overflow-hidden">
        {/* Left: Sidebar trigger & Dynamic Breadcrumb */}
        <div className="flex flex-1 items-center gap-3 min-w-0 overflow-hidden">
          <SidebarTrigger className="h-10 w-10 shrink-0 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground cursor-pointer [&_svg]:size-[18px]" />
          <div className="h-4 w-px bg-border/70 hidden sm:block shrink-0" />
          <Breadcrumb className="text-sm sm:text-[15px] min-w-0 flex-1 overflow-hidden">
            <BreadcrumbList className="flex-nowrap overflow-hidden">
              <BreadcrumbItem className="hidden xl:block shrink-0">
                <BreadcrumbLink
                  href="/dashboard"
                  className="text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
                >
                  Dashboard
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden xl:block shrink-0" />
              {getBreadcrumbs()}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right: Quick Search (⌘K / Ctrl+K), Theme Toggle & Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <span ref={searchTriggerRef} className="inline-flex shrink-0">
            <Tooltip disabled={isSearchOpen}>
              <TooltipTrigger
                delay={120}
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={openSearchModal}
                    aria-label={
                      isMacOS
                        ? "Cari menu atau fitur (Command+K)"
                        : "Cari menu atau fitur (Ctrl+K)"
                    }
                    className={cn(
                      "h-10 w-10 shrink-0 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground cursor-pointer transition-[transform,opacity,background-color,color] duration-300",
                      isSearchOpen && "scale-90 opacity-40",
                    )}
                  />
                }
              >
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={8} className="gap-2">
                <span>Cari menu</span>
                <span className="inline-flex items-center gap-0.5">
                  <kbd
                    data-slot="kbd"
                    className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-background/18 px-1 font-mono text-[10px] font-medium text-background/95"
                  >
                    {isMacOS ? "⌘" : "Ctrl"}
                  </kbd>
                  <kbd
                    data-slot="kbd"
                    className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-background/18 px-1 font-mono text-[10px] font-medium text-background/95"
                  >
                    K
                  </kbd>
                </span>
              </TooltipContent>
            </Tooltip>
          </span>

          <ThemeToggle
            variant="dropdown"
            triggerClassName="h-10 w-10 shrink-0 rounded-full border-0 bg-card text-muted-foreground hover:bg-card/80 hover:text-foreground"
          />

          <div className="h-5 w-px bg-border/70 hidden lg:block mx-0.5 shrink-0" />

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  className="h-12 rounded-full pl-1 pr-1 lg:pr-3 flex items-center gap-3 border-0 hover:bg-card transition-colors cursor-pointer shrink-0"
                />
              }
            >
              <Avatar className="h-10 w-10 shrink-0">
                <AvatarFallback className="bg-primary/12 text-primary font-semibold text-sm">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden lg:flex flex-col items-start text-left leading-snug max-w-[180px] xl:max-w-[200px]">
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
              sideOffset={8}
              className="w-60 p-1.5"
            >
              <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-[13px] font-semibold leading-none text-foreground">
                    {roleDisplay}
                  </p>
                  <p className="text-[11.5px] leading-none text-muted-foreground truncate">
                    {accountIdentifier}
                  </p>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator className="my-1 bg-border/50" />

              <DropdownMenuItem
                onClick={() => router.push("/dashboard")}
                className="text-[13px] font-medium"
              >
                <LayoutDashboard className="size-4 text-muted-foreground" />
                <span>Satu Data</span>
              </DropdownMenuItem>

              {canAccessAnggota && (
                <DropdownMenuItem
                  onClick={() => router.push("/dashboard/anggota")}
                  className="text-[13px] font-medium"
                >
                  <Users className="size-4 text-muted-foreground" />
                  <span>Anggota</span>
                </DropdownMenuItem>
              )}

              {canAccessVerifikasi && (
                <DropdownMenuItem
                  onClick={() => router.push("/dashboard/verifikasi")}
                  className="text-[13px] font-medium"
                >
                  <CheckCircle2 className="size-4 text-muted-foreground" />
                  <span>Verifikasi Pendaftar</span>
                </DropdownMenuItem>
              )}

              {hasMemberRole && (
                <DropdownMenuItem
                  onClick={() => router.push("/portal")}
                  className="text-[13px] font-medium"
                >
                  <CreditCard className="size-4 text-muted-foreground" />
                  <span>Portal Anggota &amp; KTA</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={() => router.push("/dashboard/pengaturan")}
                className="text-[13px] font-medium"
              >
                <User className="size-4 text-muted-foreground" />
                <span>Pengaturan Akun</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="my-1 bg-border/50" />

              <DropdownMenuItem
                onClick={() => setShowLogoutDialog(true)}
                variant="destructive"
                className="text-[13px] font-medium"
              >
                <LogOut className="size-4" />
                <span>Keluar</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Search Command Palette Overlay */}
      <ModalSearchMenu
        open={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        setSearchQuery={setSearchQuery}
        searchQuery={searchQuery}
        filteredSearchItems={filteredSearchItems}
        triggerRef={searchTriggerRef}
        originRect={searchOriginRect}
      />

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
