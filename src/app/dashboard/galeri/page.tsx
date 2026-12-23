"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  LayoutGrid,
  List,
  Layers,
  Check,
  ChevronDown,
  AlertCircle,
  Building2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import {
  SkeletonArticleList,
  SkeletonMediaGrid,
  SkeletonPageHeader,
} from "@/components/ui/skeleton-presets";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { useGaleri } from "@/features/galeri/hooks/useGaleri";
import {
  GaleriItem,
  GaleriFormValues,
  MediaType,
  StatusPublikasi,
  KATEGORI_GALERI_OPTIONS,
} from "@/features/galeri/types";
import { GaleriGridView } from "./components/GaleriGridView";
import { GaleriTableView } from "./components/GaleriTableView";
import { GaleriEditorDialog } from "./components/GaleriEditorDialog";
import { GaleriDetailDrawer } from "./components/GaleriDetailDrawer";
import { GaleriDeleteDialog } from "./components/GaleriDeleteDialog";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveGaleriAccess, canWriteCabangItem } from "@/lib/rbac";
import { useCabangList } from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type FilterStatus = "ALL" | StatusPublikasi;

const STATUS_FILTER_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "PUBLISHED", label: "Tayang" },
  { value: "DRAFT", label: "Draf" },
  { value: "ARCHIVED", label: "Arsip" },
];

export default function GaleriCMSPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolveGaleriAccess(user), [user]);

  const [selectedCabang, setSelectedCabang] = useState<string>("ALL");
  const [openCabangPopover, setOpenCabangPopover] = useState(false);

  const { data: cabangList = [] } = useCabangList({
    pageSize: 500,
    enabled: isReady && access.canView && access.scope !== "DPC",
  });

  const cabangNameMap = useMemo(() => {
    if (access.scope === "DPC") return undefined;
    const map: Record<string, string> = {};
    cabangList.forEach((c) => {
      map[c.uuid] = c.namaCabang;
    });
    return map;
  }, [access.scope, cabangList]);

  const canManageItem = useMemo(
    () => (item: GaleriItem) =>
      access.canManage && canWriteCabangItem(user, item.cabangUuid),
    [access.canManage, user],
  );

  const {
    items,
    stats,
    isLoading,
    addMedia,
    updateMedia,
    deleteMedia,
    toggleStatus,
    toggleFeatured,
  } = useGaleri({
    enabled: isReady && access.canView,
    fetchStats: isReady && access.canViewStats,
    ...(access.canSelectCabang && selectedCabang !== "ALL"
      ? { cabangUuid: selectedCabang }
      : {}),
  });

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMediaType, setSelectedMediaType] = useState<MediaType>("ALL");
  const [selectedKategori, setSelectedKategori] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<FilterStatus>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Popover States
  const [openKategoriPopover, setOpenKategoriPopover] = useState(false);
  const [openStatusPopover, setOpenStatusPopover] = useState(false);

  // Dialog & Drawer States
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GaleriItem | null>(null);
  const [inspectingItem, setInspectingItem] = useState<GaleriItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedMediaType !== "ALL" && item.type !== selectedMediaType) {
        return false;
      }
      if (
        selectedKategori !== "ALL" &&
        item.kategoriKegiatan !== selectedKategori
      ) {
        return false;
      }
      if (selectedStatus !== "ALL" && item.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchDesc = item.deskripsi.toLowerCase().includes(q);
        const matchLokasi = item.lokasi?.toLowerCase().includes(q) || false;
        return matchTitle || matchDesc || matchLokasi;
      }
      return true;
    });
  }, [items, selectedMediaType, selectedKategori, selectedStatus, searchQuery]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedMediaType !== "ALL" ||
    selectedKategori !== "ALL" ||
    selectedStatus !== "ALL" ||
    selectedCabang !== "ALL";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedMediaType("ALL");
    setSelectedKategori("ALL");
    setSelectedStatus("ALL");
    setSelectedCabang("ALL");
  };

  // Handler: Open Add Dialog
  const handleOpenAdd = () => {
    if (!access.canManage || access.isUnlinkedBranchAdmin) return;
    setEditingItem(null);
    setIsEditorOpen(true);
  };

  // Handler: Open Edit Dialog
  const handleOpenEdit = (item: GaleriItem) => {
    if (!canManageItem(item)) return;
    setEditingItem(item);
    setIsEditorOpen(true);
  };

  // Handler: Save (Create or Update)
  const handleSave = async (values: GaleriFormValues) => {
    if (!access.canManage) return;
    if (editingItem) {
      if (!canManageItem(editingItem)) return;
      const updated = await updateMedia(editingItem.id, values);
      if (inspectingItem?.id === editingItem.id) {
        setInspectingItem(updated || { ...editingItem, ...values });
      }
    } else {
      if (access.isUnlinkedBranchAdmin) return;
      const created = await addMedia(values);
      if (created) setInspectingItem(created);
    }
  };

  const handleToggleStatus = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target || !canManageItem(target)) return;
    const updated = await toggleStatus(id);
    if (inspectingItem?.id === id) {
      setInspectingItem((prev) =>
        prev
          ? {
              ...prev,
              status:
                updated?.status ||
                (prev.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"),
            }
          : null,
      );
    }
  };

  const allCategoryOptions = useMemo(() => {
    const set = new Set<string>(KATEGORI_GALERI_OPTIONS);
    items.forEach((it) => {
      if (it.kategoriKegiatan && it.kategoriKegiatan.trim()) {
        set.add(it.kategoriKegiatan.trim());
      }
    });
    return Array.from(set);
  }, [items]);

  const handleToggleFeatured = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target || !canManageItem(target)) return;
    if (target.type !== "VIDEO") {
      toast.error("Hanya dokumentasi video yang dapat dijadikan unggulan.");
      return;
    }
    if (target && target.status === "ARCHIVED") {
      toast.error("Item yang diarsipkan tidak dapat dijadikan unggulan.");
      return;
    }
    const updated = await toggleFeatured(id);
    if (inspectingItem?.id === id) {
      setInspectingItem((prev) =>
        prev
          ? { ...prev, featured: updated?.featured ?? !prev.featured }
          : null,
      );
    }
  };

  const deletingTarget = items.find((i) => i.id === deletingId);

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonPageHeader showTabs tabCount={4} />
        <SkeletonMediaGrid count={8} label="Memuat halaman CMS Galeri…" />
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Galeri Ditolak"
        description="Akun Anda tidak memiliki izin GALERI_READ atau GALERI_MANAGE untuk membuka halaman manajemen galeri."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header Page & Actions */}
      <DashboardPageHeader
        title="CMS Galeri & Dokumentasi Kegiatan"
        description={`Kelola dokumentasi arsip foto kegiatan, liputan video (hingga 50 MB), dan postingan media sosial PIKI${!access.canManage ? " · Mode Baca Saja" : ""}.`}
        actions={
          access.canManage ? (
            <Button
              size="sm"
              onClick={handleOpenAdd}
              disabled={access.isUnlinkedBranchAdmin}
              className={dashboardPrimaryButtonClass}
            >
              <Plus className="size-4" />
              <span>Tambah Dokumentasi</span>
            </Button>
          ) : undefined
        }
      />

      {access.isUnlinkedBranchAdmin && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-amber-500/10 px-4 py-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">
              Akun admin wilayah belum ditautkan ke Cabang
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Hubungi Superadmin DPP untuk menautkan akun Anda ke profil Cabang
              agar dapat menambah dan mengelola dokumentasi galeri.
            </p>
          </div>
        </div>
      )}

      {/* 2. Format Tabs (Sliding Pill) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={selectedMediaType}
          onValueChange={(value) => setSelectedMediaType(value as MediaType)}
        >
          <DashboardTabsList aria-label="Filter Format Media">
            <DashboardTabsTrigger value="ALL">
              <span>Semua Format</span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {stats.total}
              </span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="PHOTO">
              <span>Foto</span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {stats.photoCount}
              </span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="VIDEO">
              <span>Video</span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {stats.videoCount}
              </span>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="INSTAGRAM">
              <span>Instagram</span>
              <span className="font-mono text-xs tabular-nums opacity-75">
                {stats.instagramCount}
              </span>
            </DashboardTabsTrigger>
          </DashboardTabsList>
        </Tabs>
      </div>

      {/* 3. Filter & View Mode Surface */}
      <div className="rounded-2xl border border-black/[0.04] bg-card px-4 py-3.5 dark:border-border/60 sm:px-5">
        <div className="flex flex-col items-stretch justify-between gap-2.5 xl:flex-row xl:items-center">
          {/* Search Input */}
          <div className="relative min-w-0 flex-1 xl:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
              aria-hidden="true"
            />
            <Input
              placeholder="Cari dokumentasi kegiatan atau lokasi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(dashboardInputClass, "pl-10 pr-9")}
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          {/* Filter Controls & View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Kategori */}
            <Popover
              open={openKategoriPopover}
              onOpenChange={setOpenKategoriPopover}
            >
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    role="combobox"
                    aria-expanded={openKategoriPopover}
                    className={cn(
                      dashboardSelectTriggerClass,
                      "min-w-[155px] cursor-pointer justify-between font-normal",
                    )}
                  >
                    <span className="truncate">
                      {selectedKategori === "ALL"
                        ? "Semua Kegiatan"
                        : selectedKategori}
                    </span>
                    <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                  </Button>
                }
              />
              <PopoverContent className="w-64 rounded-xl p-0" align="end">
                <Command>
                  <CommandInput placeholder="Filter kegiatan..." />
                  <CommandList>
                    <CommandEmpty>Kategori tidak ditemukan.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="Semua Kegiatan"
                        onSelect={() => {
                          setSelectedKategori("ALL");
                          setOpenKategoriPopover(false);
                        }}
                        className="flex cursor-pointer items-center justify-between"
                      >
                        <span>Semua Kegiatan</span>
                        <Check
                          className={cn(
                            "size-3.5 text-primary",
                            selectedKategori === "ALL"
                              ? "opacity-100"
                              : "opacity-0",
                          )}
                        />
                      </CommandItem>
                      {allCategoryOptions.map((cat) => (
                        <CommandItem
                          key={cat}
                          value={cat}
                          onSelect={() => {
                            setSelectedKategori(cat);
                            setOpenKategoriPopover(false);
                          }}
                          className="flex cursor-pointer items-center justify-between"
                        >
                          <span className="truncate">{cat}</span>
                          <Check
                            className={cn(
                              "size-3.5 text-primary",
                              selectedKategori === cat
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Filter Status */}
            <Popover
              open={openStatusPopover}
              onOpenChange={setOpenStatusPopover}
            >
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    role="combobox"
                    aria-expanded={openStatusPopover}
                    className={cn(
                      dashboardSelectTriggerClass,
                      "min-w-[140px] cursor-pointer justify-between font-normal",
                    )}
                  >
                    <span className="truncate">
                      {STATUS_FILTER_OPTIONS.find(
                        (o) => o.value === selectedStatus,
                      )?.label || "Semua Status"}
                    </span>
                    <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                  </Button>
                }
              />
              <PopoverContent className="w-52 rounded-xl p-1" align="end">
                <div className="flex flex-col gap-0.5">
                  {STATUS_FILTER_OPTIONS.map((option) => {
                    const isSelected = selectedStatus === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSelectedStatus(option.value);
                          setOpenStatusPopover(false);
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                          isSelected
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-foreground hover:bg-muted",
                        )}
                      >
                        <span>{option.label}</span>
                        {isSelected && (
                          <Check className="size-3.5 text-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Filter Wilayah / Cabang (DPP) */}
            {access.canSelectCabang && (
              <Popover
                open={openCabangPopover}
                onOpenChange={setOpenCabangPopover}
              >
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      role="combobox"
                      aria-expanded={openCabangPopover}
                      className={cn(
                        dashboardSelectTriggerClass,
                        "min-w-[165px] max-w-[220px] cursor-pointer justify-between font-normal",
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">
                          {selectedCabang === "ALL"
                            ? "Semua Wilayah"
                            : cabangList.find((c) => c.uuid === selectedCabang)
                                ?.namaCabang || "Wilayah Terpilih"}
                        </span>
                      </div>
                      <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                    </Button>
                  }
                />
                <PopoverContent className="w-72 rounded-xl p-0" align="end">
                  <Command>
                    <CommandInput placeholder="Cari cabang / wilayah..." />
                    <CommandList>
                      <CommandEmpty>Cabang tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="Semua Wilayah"
                          onSelect={() => {
                            setSelectedCabang("ALL");
                            setOpenCabangPopover(false);
                          }}
                          className="flex cursor-pointer items-center justify-between"
                        >
                          <span>Semua Wilayah</span>
                          <Check
                            className={cn(
                              "size-3.5 text-primary",
                              selectedCabang === "ALL"
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                        </CommandItem>
                        {cabangList.map((c) => (
                          <CommandItem
                            key={c.uuid}
                            value={c.namaCabang}
                            onSelect={() => {
                              setSelectedCabang(c.uuid);
                              setOpenCabangPopover(false);
                            }}
                            className="flex cursor-pointer items-center justify-between"
                          >
                            <span className="truncate">{c.namaCabang}</span>
                            <Check
                              className={cn(
                                "size-3.5 text-primary",
                                selectedCabang === c.uuid
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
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

            {/* View Mode Switcher */}
            <div
              role="group"
              aria-label="Mode tampilan dokumentasi"
              className="inline-flex h-10 items-center rounded-full bg-dashboard-surface p-1 dark:bg-muted/60"
            >
              <button
                type="button"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                aria-label="Tampilan tabel"
                title="Tampilan tabel"
                className={cn(
                  "flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors",
                  viewMode === "table"
                    ? "bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-4" />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                aria-label="Tampilan grid"
                title="Tampilan grid"
                className={cn(
                  "flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors",
                  viewMode === "grid"
                    ? "bg-card text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Main Display: Loading Skeleton, Empty State, Grid View vs Table View */}
      <div className="min-h-[40vh]">
        {isLoading && items.length === 0 ? (
          viewMode === "grid" ? (
            <SkeletonMediaGrid count={8} label="Memuat dokumentasi galeri…" />
          ) : (
            <SkeletonArticleList
              count={6}
              label="Memuat tabel dokumentasi galeri…"
            />
          )
        ) : filteredItems.length === 0 ? (
          <div className="flex min-h-[38vh] flex-col items-center justify-center gap-2 rounded-2xl border border-black/[0.04] bg-card px-6 py-16 text-center dark:border-border/60">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70 dark:bg-muted/60">
              <Layers className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-1 text-sm font-semibold text-foreground">
              Tidak ada dokumentasi ditemukan
            </h3>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              {hasActiveFilters
                ? "Coba sesuaikan kata kunci pencarian atau ganti filter kegiatan, status, dan wilayah."
                : "Belum ada arsip dokumentasi media. Mulai tambahkan dokumentasi baru."}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 cursor-pointer rounded-full bg-dashboard-surface px-4 text-[13px] hover:bg-muted"
                >
                  Reset Filter
                </Button>
              )}
              {access.canManage && !access.isUnlinkedBranchAdmin && (
                <Button
                  onClick={handleOpenAdd}
                  className={dashboardPrimaryButtonClass}
                >
                  <Plus className="size-4" />
                  <span>Tambah Dokumentasi</span>
                </Button>
              )}
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <GaleriGridView
            items={filteredItems}
            canManage={access.canManage}
            canManageItem={canManageItem}
            cabangNameMap={cabangNameMap}
            onInspect={setInspectingItem}
            onEdit={handleOpenEdit}
            onDelete={setDeletingId}
            onToggleStatus={handleToggleStatus}
            onToggleFeatured={handleToggleFeatured}
          />
        ) : (
          <GaleriTableView
            items={filteredItems}
            canManage={access.canManage}
            canManageItem={canManageItem}
            cabangNameMap={cabangNameMap}
            onInspect={setInspectingItem}
            onEdit={handleOpenEdit}
            onDelete={setDeletingId}
            onToggleStatus={handleToggleStatus}
            onToggleFeatured={handleToggleFeatured}
          />
        )}
      </div>

      {/* 5. Slide-Over Editor Wizard */}
      {access.canManage && (
        <GaleriEditorDialog
          open={isEditorOpen}
          onOpenChange={setIsEditorOpen}
          editingItem={editingItem}
          canSelectCabang={access.canSelectCabang}
          cabangOptions={cabangList}
          onSave={handleSave}
        />
      )}

      {/* 6. Slide-Over Detail Drawer */}
      <GaleriDetailDrawer
        item={inspectingItem}
        allItems={filteredItems}
        canManage={access.canManage}
        canManageItem={canManageItem}
        onClose={() => setInspectingItem(null)}
        onEdit={handleOpenEdit}
        onDelete={setDeletingId}
        onToggleStatus={handleToggleStatus}
        onToggleFeatured={handleToggleFeatured}
        onNavigate={setInspectingItem}
      />

      {/* 7. Delete Confirmation Dialog */}
      {access.canManage && (
        <GaleriDeleteDialog
          open={Boolean(deletingId)}
          onOpenChange={(open) => !open && setDeletingId(null)}
          title={deletingTarget?.title}
          onConfirm={async () => {
            if (deletingId) {
              await deleteMedia(deletingId);
              if (inspectingItem?.id === deletingId) {
                setInspectingItem(null);
              }
              setDeletingId(null);
            }
          }}
        />
      )}
    </DashboardPageShell>
  );
}
