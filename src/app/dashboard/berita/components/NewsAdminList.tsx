"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Archive,
  Building2,
  ExternalLink,
  MapPin,
  MoreVertical,
  Newspaper,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SkeletonArticleList,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useAdminNews,
  useArchiveNews,
  useNewsCabangOptions,
  useNewsScope,
} from "@/hooks/api/useNews";
import { getSafeImageSrc } from "@/features/galeri/types";
import {
  canManageNewsItem,
  formatNewsDate,
  formatViewers,
  tingkatLabel,
  tingkatOf,
  TingkatOrganisasi,
} from "@/lib/news";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hasAnyPermission, hasPermission, isSuperAdmin } from "@/lib/rbac";
import { NewsTaxonomiesTab } from "./NewsTaxonomiesTab";

const STATUS = ["", "PUBLISHED", "DRAFT", "ARCHIVED"] as const;

type StatusTone = "positive" | "warning" | "neutral";

const STATUS_META: Record<string, { label: string; tone: StatusTone }> = {
  PUBLISHED: { label: "Terbit", tone: "positive" },
  DRAFT: { label: "Draf", tone: "warning" },
  ARCHIVED: { label: "Arsip", tone: "neutral" },
};

export function NewsAdminList() {
  const { user } = useCurrentUser();
  const scope = useNewsScope();
  const [activeMainTab, setActiveMainTab] = useState<"berita" | "taksonomi">(
    "berita",
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tingkat, setTingkat] = useState<"SEMUA" | TingkatOrganisasi>("SEMUA");
  const [cabangUuid, setCabangUuid] = useState("");
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 350);
  const cabangQuery = useNewsCabangOptions(Boolean(scope?.isManageAll));
  const archiveNews = useArchiveNews();

  const superAdmin = isSuperAdmin(user);
  const canCreateKategori =
    superAdmin || hasPermission(user, "NEWS_KATEGORI_CREATE");
  const canUpdateKategori =
    superAdmin || hasPermission(user, "NEWS_KATEGORI_UPDATE");
  const canDeleteKategori =
    superAdmin || hasPermission(user, "NEWS_KATEGORI_DELETE");
  const canCreateTag = superAdmin || hasPermission(user, "NEWS_TAG_CREATE");
  const canUpdateTag = superAdmin || hasPermission(user, "NEWS_TAG_UPDATE");
  const canDeleteTag = superAdmin || hasPermission(user, "NEWS_TAG_DELETE");
  const canAccessTaxonomies =
    superAdmin ||
    hasAnyPermission(user, [
      "NEWS_KATEGORI_READ",
      "NEWS_KATEGORI_CREATE",
      "NEWS_KATEGORI_UPDATE",
      "NEWS_KATEGORI_DELETE",
      "NEWS_TAG_READ",
      "NEWS_TAG_CREATE",
      "NEWS_TAG_UPDATE",
      "NEWS_TAG_DELETE",
    ]);

  const canFetchNews = Boolean(
    scope && scope.canRead && scope.hasCabangBinding,
  );

  // Muat daftar berita sesuai cakupan wilayah & cabang agar ringkasan konsisten
  const query = useAdminNews(
    {
      search: debouncedSearch || undefined,
      cabangUuid: scope?.isManageAll ? cabangUuid || undefined : undefined,
      currentPage: 1,
      pageSize: 100,
    },
    { enabled: canFetchNews },
  );

  const rawItems = useMemo(() => query.data?.items ?? [], [query.data?.items]);

  const stats = useMemo(() => {
    let published = 0;
    let draft = 0;
    let archived = 0;
    let totalViews = 0;
    for (const item of rawItems) {
      if (item.statusNewsUtama === "PUBLISHED") published++;
      else if (item.statusNewsUtama === "DRAFT") draft++;
      else if (item.statusNewsUtama === "ARCHIVED") archived++;
      totalViews += Number(item.jumlah_dibaca || 0);
    }
    return { total: rawItems.length, published, draft, archived, totalViews };
  }, [rawItems]);

  const items = useMemo(
    () =>
      rawItems.filter((item) => {
        if (status && item.statusNewsUtama !== status) return false;
        if (tingkat !== "SEMUA" && tingkatOf(item) !== tingkat) return false;
        return true;
      }),
    [rawItems, status, tingkat],
  );

  const cabangSelectOptions = useMemo(
    () => [
      { value: "__all__", label: "Semua Wilayah / Cabang" },
      ...(cabangQuery.data ?? []).map((c) => ({
        value: c.uuid,
        label: c.namaCabang,
        subLabel: c.provinsi || undefined,
      })),
    ],
    [cabangQuery.data],
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(status) ||
    tingkat !== "SEMUA" ||
    Boolean(cabangUuid);

  const handleResetFilters = () => {
    setSearch("");
    setStatus("");
    setTingkat("SEMUA");
    setCabangUuid("");
  };

  if (!scope) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader showTabs tabCount={4} />
        <SkeletonArticleList count={5} label="Memuat ruang redaksi berita…" />
      </DashboardPageShell>
    );
  }

  if (!scope.canRead) {
    return (
      <AccessDeniedState
        title="Akses CMS Berita Ditolak"
        description="Akun Anda tidak memiliki izin untuk membuka manajemen berita. Hubungi Administrator DPP untuk meminta hak akses redaksi."
        scopeLabel={`Cakupan: ${tingkatLabel(scope.tingkat)}`}
      />
    );
  }

  if (!scope.hasCabangBinding) {
    return (
      <AccessDeniedState
        title="Akun Belum Terhubung ke Cabang"
        description="Akun admin DPD/DPC Anda belum terhubung ke profil cabang mana pun sehingga berita tidak dapat dimuat atau dikelola. Hubungi Administrator DPP untuk menautkan akun ke cabang."
        scopeLabel={`Cakupan: ${tingkatLabel(scope.tingkat)}`}
      />
    );
  }

  const statItems = [
    { value: "", label: "Total", count: stats.total, dot: "bg-primary" },
    {
      value: "PUBLISHED",
      label: "Terbit",
      count: stats.published,
      dot: "bg-emerald-500",
    },
    { value: "DRAFT", label: "Draf", count: stats.draft, dot: "bg-amber-500" },
    {
      value: "ARCHIVED",
      label: "Arsip",
      count: stats.archived,
      dot: "bg-muted-foreground/60",
    },
  ];

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="CMS Berita"
        description={
          scope.isManageAll
            ? `Kelola publikasi berita pusat (DPP), DPD provinsi, dan DPC kabupaten/kota dalam satu ruang redaksi · Redaksi ${tingkatLabel(scope.tingkat)}.`
            : `Kelola publikasi berita untuk cakupan ${scope.cabangName || tingkatLabel(scope.tingkat)}.`
        }
        actions={
          scope.canCreate && activeMainTab === "berita" ? (
            <Button
              size="sm"
              className={dashboardPrimaryButtonClass}
              nativeButton={false}
              render={<Link href="/dashboard/berita/baru" />}
            >
              <Plus className="size-4" />
              <span>Tulis Berita</span>
            </Button>
          ) : undefined
        }
      />

      {/* 1b. Top-level Tabs: Daftar Berita | Kategori & Tag */}
      {canAccessTaxonomies ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={activeMainTab}
            onValueChange={(value) =>
              setActiveMainTab(value as "berita" | "taksonomi")
            }
          >
            <DashboardTabsList aria-label="Menu pengelolaan berita">
              <DashboardTabsTrigger value="berita">
                Daftar Berita
              </DashboardTabsTrigger>
              <DashboardTabsTrigger value="taksonomi">
                Kategori &amp; Tag
              </DashboardTabsTrigger>
            </DashboardTabsList>
          </Tabs>
        </div>
      ) : null}

      {activeMainTab === "taksonomi" && canAccessTaxonomies ? (
        <NewsTaxonomiesTab
          canCreateKategori={canCreateKategori}
          canUpdateKategori={canUpdateKategori}
          canDeleteKategori={canDeleteKategori}
          canCreateTag={canCreateTag}
          canUpdateTag={canUpdateTag}
          canDeleteTag={canDeleteTag}
        />
      ) : (
        <>
          {/* 2. Tab Tingkatan (Sliding Pill) + Ringkasan Status Terpadu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {scope.isManageAll ? (
          <Tabs
            value={tingkat}
            onValueChange={(value) =>
              setTingkat(value as "SEMUA" | TingkatOrganisasi)
            }
          >
            <DashboardTabsList aria-label="Filter tingkatan organisasi">
              <DashboardTabsTrigger value="SEMUA">
                Semua Tingkatan
              </DashboardTabsTrigger>
              <DashboardTabsTrigger value="DPP">DPP Pusat</DashboardTabsTrigger>
              <DashboardTabsTrigger value="DPD">
                DPD Provinsi
              </DashboardTabsTrigger>
              <DashboardTabsTrigger value="DPC">
                DPC Kab/Kota
              </DashboardTabsTrigger>
            </DashboardTabsList>
          </Tabs>
        ) : null}

        <div
          role="group"
          aria-label="Ringkasan status berita"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-black/[0.04] bg-card p-1.5 text-xs dark:border-border/60"
        >
          {statItems.map((stat) => {
            const isActive = status === stat.value;
            return (
              <button
                key={stat.label}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setStatus(isActive && stat.value !== "" ? "" : stat.value)
                }
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                  isActive
                    ? "bg-dashboard-surface font-medium text-foreground dark:bg-muted"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn("size-1.5 shrink-0 rounded-full", stat.dot)}
                  aria-hidden="true"
                />
                <span>{stat.label}</span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {stat.count}
                </span>
              </button>
            );
          })}

          <span
            aria-hidden="true"
            className="mx-1 hidden h-4 w-px bg-border/60 sm:inline-block"
          />

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-muted-foreground">
            <span>Pembaca</span>
            <strong className="font-mono font-semibold tabular-nums text-foreground">
              {formatViewers(stats.totalViews)}
            </strong>
          </span>
        </div>
      </div>

      {/* 3. Unified Editorial Card (Toolbar + List) */}
      <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-border/60">
        {/* Toolbar */}
        <div className="flex flex-col gap-2.5 border-b border-border/50 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul, slug, atau ringkasan berita..."
              className={cn(dashboardInputClass, "pl-10 pr-9")}
            />
            {search ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <div className="sm:w-40">
              <Select
                value={status || "__all__"}
                onValueChange={(value) =>
                  setStatus(!value || value === "__all__" ? "" : value)
                }
              >
                <SelectTrigger
                  aria-label="Filter status berita"
                  className={cn(dashboardSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS.map((item) => (
                    <SelectItem key={item || "all"} value={item || "__all__"}>
                      {item === "" ? "Semua Status" : statusLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {scope.isManageAll ? (
              <div className="sm:w-60">
                <SearchableSelect
                  value={cabangUuid || "__all__"}
                  onValueChange={(value) =>
                    setCabangUuid(value === "__all__" ? "" : value)
                  }
                  options={cabangSelectOptions}
                  placeholder="Semua Wilayah / Cabang"
                  searchPlaceholder="Cari wilayah / cabang..."
                  emptyMessage="Wilayah tidak ditemukan."
                  icon={
                    <Building2 className="size-3.5 text-muted-foreground" />
                  }
                  triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                />
              </div>
            ) : (
              <div className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-dashboard-surface px-3.5 text-[13px] font-medium text-muted-foreground dark:bg-muted/50">
                <MapPin
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {scope.cabangName || tingkatLabel(scope.tingkat)}
                </span>
              </div>
            )}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-10 cursor-pointer rounded-full px-3.5 text-[13px] text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* List Body */}
        {query.isLoading ? (
          <div className="p-4 sm:p-5">
            <SkeletonArticleList count={5} label="Memuat daftar berita…" />
          </div>
        ) : query.isError ? (
          <div className="p-5">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Gagal memuat daftar berita</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {(query.error as Error).message}
                </p>
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
              <Newspaper className="size-5" aria-hidden="true" />
            </div>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {hasActiveFilters
                ? "Tidak ada berita yang cocok"
                : "Belum ada artikel berita"}
            </p>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              {hasActiveFilters
                ? "Coba ubah kata kunci pencarian, status, atau pilihan wilayah cabang."
                : "Mulai publikasikan kabar organisasi pertama melalui tombol Tulis Berita."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="mt-2 h-9 cursor-pointer rounded-full bg-dashboard-surface px-4 text-[13px] hover:bg-muted"
              >
                Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {items.map((item) => {
              const statusMeta =
                STATUS_META[item.statusNewsUtama] ?? STATUS_META.DRAFT;
              const thumb = item.url_thumbnail_img
                ? getSafeImageSrc(item.url_thumbnail_img, "")
                : "";
              const canEdit = scope.canUpdate && canManageNewsItem(scope, item);
              const canArchive =
                scope.canArchive &&
                canManageNewsItem(scope, item) &&
                item.statusNewsUtama !== "ARCHIVED";

              return (
                <article
                  key={item.uuid}
                  className="group flex flex-col gap-4 px-4 py-4 transition-colors hover:bg-dashboard-surface/55 sm:flex-row sm:items-center sm:px-5"
                >
                  {/* Thumbnail 16:10 */}
                  <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-dashboard-surface dark:bg-muted/60 sm:w-36 md:w-40">
                    {thumb ? (
                      <Image
                        src={thumb}
                        alt={item.judul}
                        fill
                        sizes="(max-width: 640px) 100vw, 160px"
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                        <Newspaper className="size-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  {/* Konten Artikel */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <StatusDotPill
                        label={statusMeta.label}
                        tone={statusMeta.tone}
                      />
                      <span className="font-medium text-foreground/80">
                        {tingkatLabel(tingkatOf(item))}
                      </span>
                      <span aria-hidden="true" className="text-border">
                        ·
                      </span>
                      <span className="max-w-[220px] truncate">
                        {item.cabang?.namaCabang || "Pusat (DPP)"}
                      </span>
                    </div>

                    <h2 className="line-clamp-1 text-[15px] font-semibold leading-snug text-foreground">
                      {item.judul}
                    </h2>

                    {item.ringkasan && (
                      <p className="line-clamp-1 text-[13px] leading-relaxed text-muted-foreground">
                        {item.ringkasan}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                      <span>
                        {formatNewsDate(item.published_at || item.insert_at)}
                      </span>
                      <span aria-hidden="true" className="text-border">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatViewers(item.jumlah_dibaca)} pembaca
                      </span>
                      <span
                        aria-hidden="true"
                        className="hidden text-border md:inline"
                      >
                        ·
                      </span>
                      <span className="hidden truncate font-mono text-[11.5px] opacity-75 md:inline">
                        /{item.slug}
                      </span>
                    </div>
                  </div>

                  {/* Menu Aksi ⋮ */}
                  <div className="flex shrink-0 items-center justify-end sm:self-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Menu aksi berita: ${item.judul}`}
                            className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                          />
                        }
                      >
                        <MoreVertical className="size-4" aria-hidden="true" />
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="end"
                        sideOffset={6}
                        className="min-w-44 rounded-xl"
                      >
                        {item.statusNewsUtama === "PUBLISHED" && (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-lg"
                            nativeButton={false}
                            render={
                              <Link
                                href={`/berita/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            }
                          >
                            <ExternalLink className="size-4 shrink-0" />
                            <span>Lihat di Publik</span>
                          </DropdownMenuItem>
                        )}

                        {canEdit && (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-lg"
                            nativeButton={false}
                            render={
                              <Link
                                href={`/dashboard/berita/${item.uuid}/edit`}
                              />
                            }
                          >
                            <Pencil className="size-4 shrink-0" />
                            <span>Sunting Berita</span>
                          </DropdownMenuItem>
                        )}

                        {canArchive && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              className="cursor-pointer rounded-lg"
                              onClick={() => setArchiveId(item.uuid)}
                            >
                              <Archive className="size-4 shrink-0" />
                              <span>Arsipkan</span>
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(archiveId)}
        onOpenChange={(open) => !open && setArchiveId(null)}
        title="Arsipkan berita?"
        description="Berita yang diarsipkan akan disembunyikan dari halaman publik. Admin cabang hanya dapat mengarsipkan berita miliknya."
        confirmText="Ya, Arsipkan"
        cancelText="Batal"
        variant="destructive"
        onConfirm={() => {
          if (!archiveId) return;
          archiveNews.mutate(archiveId, {
            onSuccess: () => {
              toast.success("Berita berhasil diarsipkan");
              setArchiveId(null);
            },
            onError: (error) => toast.error(error.message),
          });
        }}
      />
    </DashboardPageShell>
  );
}

function statusLabel(status: string) {
  if (status === "PUBLISHED") return "Terbit";
  if (status === "DRAFT") return "Draf";
  if (status === "ARCHIVED") return "Arsip";
  return status;
}
