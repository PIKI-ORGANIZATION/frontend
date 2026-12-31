"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  usePeriodeList,
  usePeriodeMutations,
  useStrukturList,
  useStrukturMutations,
  useJabatanList,
  useBidangList,
} from "@/features/pengurus/hooks/usePengurus";
import {
  PengurusItem,
  KategoriPengurus,
  PeriodeKepengurusanItem,
  PeriodeFormValues,
  StrukturFormValues,
  toPengurusItem,
} from "@/features/pengurus/types";
import { useGetDaftarAnggota } from "@/hooks/api/useAnggota";
import { useCabangList } from "@/features/wilayah/hooks/useWilayah";
import { useMasterProvinsi } from "@/hooks/api/useWilayah";
import {
  CabangEntityFilterPopover,
  WilayahFilterPopover,
} from "@/components/dashboard/filters/wilayah-cabang-filters";
import { PengurusEditorDialog } from "./components/PengurusEditorDialog";
import { PeriodeEditorDialog } from "./components/PeriodeEditorDialog";
import { PengurusDetailDrawer } from "./components/PengurusDetailDrawer";
import { PengurusGridView } from "./components/PengurusGridView";
import { MasterBidangJabatanTab } from "./components/MasterBidangJabatanTab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  SkeletonTablePage,
  SkeletonTableRows,
} from "@/components/ui/skeleton-presets";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DashboardPageHeader,
  DashboardPageShell,
  DashboardTabCount,
  DashboardTabsList,
  DashboardTabsTrigger,
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  Users,
  LayoutGrid,
  List,
  Calendar,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  MoreVertical,
  Search,
  X,
} from "lucide-react";
import { AccessDeniedState } from "@/components/dashboard/AccessDeniedState";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolvePengurusCmsAccess, canWriteCabangItem } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type ActiveTab = "struktur" | "periode" | "master";
type FilterKategori = "ALL" | KategoriPengurus;

export default function PengurusCMSPage() {
  const { user, isReady } = useCurrentUser();
  const access = useMemo(() => resolvePengurusCmsAccess(user), [user]);

  const [activeTab, setActiveTab] = useState<ActiveTab>("struktur");
  const [selectedPeriodeUuid, setSelectedPeriodeUuid] = useState<string>("ALL");
  const [selectedWilayah, setSelectedWilayah] = useState<string>("");
  const [selectedCabangUuid, setSelectedCabangUuid] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKategori, setSelectedKategori] =
    useState<FilterKategori>("ALL");
  const [viewMode, setViewMode] = useState<"table" | "grid">("grid");

  // Inspector & Dialog States
  const [inspectorItem, setInspectorItem] = useState<PengurusItem | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PengurusItem | null>(null);
  const [deletingStrukturId, setDeletingStrukturId] = useState<string | null>(
    null,
  );

  const [isPeriodeDialogOpen, setIsPeriodeDialogOpen] = useState(false);
  const [editingPeriode, setEditingPeriode] =
    useState<PeriodeKepengurusanItem | null>(null);
  const [deletingPeriodeTarget, setDeletingPeriodeTarget] =
    useState<PeriodeKepengurusanItem | null>(null);

  // API Queries
  const { data: periodeList = [], isLoading: isPeriodeLoading } =
    usePeriodeList({
      fixed: "all",
      enabled: isReady && access.canView,
    });

  const { data: strukturRaw = [], isLoading: isStrukturLoading } =
    useStrukturList({
      periodeUuid: selectedPeriodeUuid,
      fixed: "all",
      enabled: isReady && access.canView,
    });

  const { data: jabatanList = [], isLoading: isJabatanLoading } =
    useJabatanList(isReady && access.canManage);
  const { data: bidangList = [], isLoading: isBidangLoading } = useBidangList(
    isReady && access.canManage,
  );
  const { data: anggotaRes } = useGetDaftarAnggota(
    { pageSize: 200 },
    { enabled: isReady && access.canManage },
  );
  const { data: cabangList = [] } = useCabangList({
    pageSize: 500,
    enabled: isReady && access.canView,
  });
  const { data: masterProvinsi = [] } = useMasterProvinsi();

  const wilayahOptions = useMemo(
    () =>
      [...masterProvinsi]
        .filter((p) => Boolean(p.kode_provinsi && p.nama_provinsi))
        .map((p) => ({
          kodeProvinsi: p.kode_provinsi.replace(/\./g, "").trim(),
          nama: p.nama_provinsi.trim(),
        }))
        .sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    [masterProvinsi],
  );

  const cabangByUuid = useMemo(
    () => new Map(cabangList.map((c) => [c.uuid, c])),
    [cabangList],
  );

  const provNameByCode = useMemo(
    () => new Map(wilayahOptions.map((w) => [w.kodeProvinsi, w.nama])),
    [wilayahOptions],
  );

  // Mutations
  const { createPeriode, updatePeriode, deletePeriode } = usePeriodeMutations();
  const { createStruktur, updateStruktur, deleteStruktur } =
    useStrukturMutations();

  const anggotaList = useMemo(() => anggotaRes?.data ?? [], [anggotaRes]);

  const items: PengurusItem[] = useMemo(
    () => strukturRaw.map(toPengurusItem),
    [strukturRaw],
  );

  const canManageItem = useMemo(
    () => (item: PengurusItem) =>
      access.canManage && canWriteCabangItem(user, item.cabangUuid),
    [access.canManage, user],
  );

  const canManagePeriode = useMemo(
    () => (periode: PeriodeKepengurusanItem) =>
      access.canManage && canWriteCabangItem(user, periode.cabangUuid),
    [access.canManage, user],
  );

  // Periode yang boleh dipilih saat menambah/mengedit struktur
  const writablePeriodeList = useMemo(
    () => periodeList.filter((p) => canManagePeriode(p)),
    [periodeList, canManagePeriode],
  );

  const periodeFilterOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Periode" },
      ...periodeList.map((p) => ({
        value: p.uuid,
        label: p.namaPeriode,
        subLabel: p.cabang?.namaCabang || "Pusat (DPP)",
      })),
    ],
    [periodeList],
  );

  const filteredItems = useMemo(() => {
    const selectedProvName = selectedWilayah
      ? (provNameByCode.get(selectedWilayah) || "").toLowerCase()
      : "";

    return items
      .filter((item) => {
        if (selectedKategori !== "ALL" && item.kategori !== selectedKategori) {
          return false;
        }
        if (selectedCabangUuid !== "ALL") {
          if (selectedCabangUuid === "pusat") {
            const c = item.cabangUuid ? cabangByUuid.get(item.cabangUuid) : null;
            if (item.cabangUuid && c?.isCabang !== false) return false;
          } else if (item.cabangUuid !== selectedCabangUuid) {
            return false;
          }
        }
        if (selectedWilayah) {
          const c = item.cabangUuid ? cabangByUuid.get(item.cabangUuid) : null;
          const itemProvCode = c?.dpdRef?.kodeProvinsi
            ?.replace(/\./g, "")
            .trim();
          const itemProvName = (c?.provinsi || c?.dpdRef?.dpd || "")
            .trim()
            .toLowerCase();
          const codeMatch =
            Boolean(itemProvCode) && itemProvCode === selectedWilayah;
          const nameMatch =
            Boolean(itemProvName) &&
            Boolean(selectedProvName) &&
            (itemProvName === selectedProvName ||
              itemProvName.includes(selectedProvName) ||
              selectedProvName.includes(itemProvName));
          if (!codeMatch && !nameMatch) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNama = item.nama.toLowerCase().includes(q);
          const matchJabatan = item.jabatan.toLowerCase().includes(q);
          const matchBidang = item.bidang?.toLowerCase().includes(q);
          return matchNama || matchJabatan || matchBidang;
        }
        return true;
      })
      .sort((a, b) => a.urutan - b.urutan);
  }, [
    items,
    selectedKategori,
    selectedCabangUuid,
    selectedWilayah,
    cabangByUuid,
    provNameByCode,
    searchQuery,
  ]);

  const stats = useMemo(
    () => ({
      total: items.length,
      inti: items.filter((i) => i.kategori === "INTI").length,
      bidang: items.filter((i) => i.kategori === "BIDANG").length,
      penasehat: items.filter((i) => i.kategori === "PENASEHAT").length,
      activePeriode: periodeList.filter((p) => p.isAktif).length,
    }),
    [items, periodeList],
  );

  const hasActiveStrukturFilters =
    selectedKategori !== "ALL" ||
    selectedPeriodeUuid !== "ALL" ||
    Boolean(selectedWilayah) ||
    selectedCabangUuid !== "ALL" ||
    searchQuery.trim() !== "";

  const handleResetStrukturFilters = () => {
    setSelectedKategori("ALL");
    setSelectedPeriodeUuid("ALL");
    setSelectedWilayah("");
    setSelectedCabangUuid("ALL");
    setSearchQuery("");
  };

  // Handlers Struktur
  const handleOpenAddStruktur = () => {
    if (!access.canManage || access.isUnlinkedBranchAdmin) return;
    setEditingItem(null);
    setIsEditorOpen(true);
  };

  const handleOpenEditStruktur = (item: PengurusItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!canManageItem(item)) return;
    setEditingItem(item);
    setIsEditorOpen(true);
  };

  const handleSaveStruktur = async (values: StrukturFormValues) => {
    if (editingItem) {
      await updateStruktur.mutateAsync({ uuid: editingItem.id, values });
    } else {
      await createStruktur.mutateAsync(values);
    }
  };

  const handleConfirmDeleteStruktur = async () => {
    if (!deletingStrukturId) return;
    await deleteStruktur.mutateAsync(deletingStrukturId);
    if (inspectorItem?.id === deletingStrukturId) {
      setInspectorItem(null);
    }
    setDeletingStrukturId(null);
  };

  // Handlers Periode
  const handleSavePeriode = async (values: PeriodeFormValues) => {
    if (editingPeriode) {
      await updatePeriode.mutateAsync({ uuid: editingPeriode.uuid, values });
    } else {
      await createPeriode.mutateAsync(values);
    }
  };

  const handleConfirmDeletePeriode = async () => {
    if (!deletingPeriodeTarget) return;
    await deletePeriode.mutateAsync(deletingPeriodeTarget.uuid);
    if (selectedPeriodeUuid === deletingPeriodeTarget.uuid) {
      setSelectedPeriodeUuid("ALL");
    }
    setDeletingPeriodeTarget(null);
  };

  if (!isReady) {
    return (
      <DashboardPageShell>
        <SkeletonTablePage
          showTabs
          tabCount={2}
          columns={5}
          rows={6}
          label="Memuat CMS Data Pengurus…"
        />
      </DashboardPageShell>
    );
  }

  if (!access.canView) {
    return (
      <AccessDeniedState
        title="Akses CMS Pengurus Ditolak"
        description="Akun Anda tidak memiliki izin melihat atau mengelola data periode dan struktur kepengurusan."
      />
    );
  }

  return (
    <DashboardPageShell>
      {/* 1. Header */}
      <DashboardPageHeader
        title="Kepengurusan & Struktur"
        description={`Kelola masa bakti periode kepengurusan serta susunan pengurus organisasi sesuai hierarki wilayah DPP, DPD, dan DPC · Cakupan ${access.scope}${!access.canManage ? " (Mode Baca Saja)" : ""}.`}
        actions={
          access.canManage && activeTab !== "master" ? (
            activeTab === "struktur" ? (
              <Button
                size="sm"
                onClick={handleOpenAddStruktur}
                disabled={
                  access.isUnlinkedBranchAdmin ||
                  writablePeriodeList.length === 0
                }
                className={dashboardPrimaryButtonClass}
              >
                <Plus className="size-4" />
                <span>Tambah Pengurus</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setEditingPeriode(null);
                  setIsPeriodeDialogOpen(true);
                }}
                disabled={access.isUnlinkedBranchAdmin}
                className={dashboardPrimaryButtonClass}
              >
                <Plus className="size-4" />
                <span>Tambah Periode</span>
              </Button>
            )
          ) : undefined
        }
      />

      {access.isUnlinkedBranchAdmin && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-amber-500/10 px-4 py-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">
              Akun admin wilayah belum ditautkan ke Cabang
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Hubungi Superadmin DPP untuk menautkan akun Anda ke profil Cabang
              agar dapat membuat periode dan struktur kepengurusan.
            </p>
          </div>
        </div>
      )}

      {/* 2. Primary Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as ActiveTab)}
        >
          <DashboardTabsList aria-label="Bagian Kepengurusan">
            <DashboardTabsTrigger value="struktur">
              <span>Struktur Pengurus</span>
              <DashboardTabCount>{items.length}</DashboardTabCount>
            </DashboardTabsTrigger>
            <DashboardTabsTrigger value="periode">
              <span>Periode Kepengurusan</span>
              <DashboardTabCount>{periodeList.length}</DashboardTabCount>
            </DashboardTabsTrigger>
            {access.canManageMaster ? (
              <DashboardTabsTrigger value="master">
                <span>Bidang &amp; Jabatan</span>
                <DashboardTabCount>
                  {bidangList.length + jabatanList.length}
                </DashboardTabCount>
              </DashboardTabsTrigger>
            ) : null}
          </DashboardTabsList>
        </Tabs>
      </div>

      {/* 3. Tab Panel: Struktur Organisasi */}
      {activeTab === "struktur" && (
        <div
          role="tabpanel"
          aria-label="Struktur Organisasi"
          className="space-y-4"
        >
          {access.canManage &&
            !access.isUnlinkedBranchAdmin &&
            !isPeriodeLoading &&
            writablePeriodeList.length === 0 && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-black/[0.04] bg-card px-5 py-4 text-[13px] dark:border-transparent sm:flex-row sm:items-center">
                <span className="text-muted-foreground">
                  Belum ada{" "}
                  <strong className="font-medium text-foreground">
                    Periode Kepengurusan
                  </strong>{" "}
                  untuk cabang Anda. Buat periode terlebih dahulu sebelum
                  menambahkan pengurus ke struktur.
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className={cn(
                    dashboardGhostButtonClass,
                    "h-9 shrink-0 self-start sm:self-center",
                  )}
                  onClick={() => {
                    setActiveTab("periode");
                    setEditingPeriode(null);
                    setIsPeriodeDialogOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 size-3.5" />
                  Buat Periode
                </Button>
              </div>
            )}

          {/* Filter Surface: Search kiri, Dropdown filter kanan */}
          <div className="rounded-2xl border border-black/[0.04] bg-card px-4 py-3.5 dark:border-transparent sm:px-5">
            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative min-w-0 flex-1 xl:max-w-md">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
                  aria-hidden="true"
                />
                <Input
                  placeholder="Cari nama, jabatan, bidang..."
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

              <div className="flex flex-wrap items-center gap-2">
                {wilayahOptions.length > 0 ? (
                  <WilayahFilterPopover
                    multiple={false}
                    options={wilayahOptions}
                    selected={selectedWilayah ? [selectedWilayah] : []}
                    onToggle={(kode) =>
                      setSelectedWilayah((prev) => (prev === kode ? "" : kode))
                    }
                    onClear={() => setSelectedWilayah("")}
                    size="md"
                    triggerVariant="surface"
                    showIcon
                  />
                ) : null}

                {access.canSelectCabang && cabangList.length > 0 ? (
                  <CabangEntityFilterPopover
                    cabangList={cabangList}
                    value={selectedCabangUuid}
                    onValueChange={setSelectedCabangUuid}
                    allValue="ALL"
                    includePusatOption
                    size="md"
                    triggerVariant="surface"
                    showIcon
                  />
                ) : null}

                <div className="w-full sm:w-48">
                  <Select
                    value={selectedKategori}
                    onValueChange={(value) => {
                      if (value) {
                        setSelectedKategori(value as "ALL" | KategoriPengurus);
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label="Filter kategori kepengurusan"
                      className={cn(dashboardSelectTriggerClass, "w-full")}
                    >
                      <SelectValue placeholder="Semua Kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        Semua Kategori ({stats.total})
                      </SelectItem>
                      <SelectItem value="INTI">
                        Pimpinan Inti ({stats.inti})
                      </SelectItem>
                      <SelectItem value="BIDANG">
                        Bidang ({stats.bidang})
                      </SelectItem>
                      <SelectItem value="PENASEHAT">
                        Penasehat ({stats.penasehat})
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-full sm:w-56">
                  <SearchableSelect
                    value={selectedPeriodeUuid}
                    onValueChange={setSelectedPeriodeUuid}
                    options={periodeFilterOptions}
                    placeholder="Semua Periode"
                    searchPlaceholder="Cari periode..."
                    triggerClassName={cn(dashboardSelectTriggerClass, "w-full")}
                  />
                </div>

                {hasActiveStrukturFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetStrukturFilters}
                    className="h-10 cursor-pointer rounded-full px-3.5 text-[13px] text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                  >
                    <RotateCcw className="mr-1.5 size-3.5" />
                    Reset
                  </Button>
                )}

                <div
                  role="group"
                  aria-label="Mode tampilan struktur"
                  className="inline-flex h-10 items-center rounded-full bg-dashboard-surface p-1"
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

          {/* Content */}
          {viewMode === "grid" ? (
            <PengurusGridView
              items={filteredItems}
              isLoaded={!isStrukturLoading}
              canManage={access.canManage}
              canManageItem={canManageItem}
              activeId={inspectorItem?.id}
              onSelect={(item) => setInspectorItem(item)}
              onEdit={handleOpenEditStruktur}
              onDelete={(id, e) => {
                e.stopPropagation();
                const target = items.find((i) => i.id === id);
                if (target && canManageItem(target)) setDeletingStrukturId(id);
              }}
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
              <Table>
                <TableHeader className="bg-dashboard-surface/60 dark:bg-muted/30">
                  <TableRow className="border-b border-border/50 hover:bg-transparent">
                    <TableHead className="py-3.5 pl-5 text-[13px] font-medium text-muted-foreground">
                      Nama &amp; Jabatan
                    </TableHead>
                    <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
                      Bidang
                    </TableHead>
                    <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
                      Periode &amp; Wilayah
                    </TableHead>
                    <TableHead className="py-3.5 text-center text-[13px] font-medium text-muted-foreground">
                      Urutan
                    </TableHead>
                    <TableHead className="py-3.5 pr-5 text-right text-[13px] font-medium text-muted-foreground">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/40">
                  {isStrukturLoading ? (
                    <SkeletonTableRows rows={6} columns={5} />
                  ) : filteredItems.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="py-16 text-center">
                        <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                          <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70">
                            <Users className="size-5" aria-hidden="true" />
                          </div>
                          <p className="mt-1 text-sm font-semibold text-foreground">
                            {hasActiveStrukturFilters
                              ? "Tidak ada pengurus yang cocok"
                              : "Belum ada data struktur pengurus"}
                          </p>
                          <p className="max-w-sm text-[13px]">
                            {hasActiveStrukturFilters
                              ? "Coba ubah kategori, periode, atau kata kunci pencarian."
                              : "Klik tombol Tambah Pengurus untuk mulai menyusun struktur."}
                          </p>
                          {hasActiveStrukturFilters && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleResetStrukturFilters}
                              className="mt-2 h-9 cursor-pointer rounded-full bg-dashboard-surface px-4 text-[13px] hover:bg-muted"
                            >
                              Reset Filter
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredItems.map((item) => {
                      const itemCanManage = canManageItem(item);
                      return (
                        <TableRow
                          key={item.id}
                          onClick={() => setInspectorItem(item)}
                          className="cursor-pointer border-0 transition-colors hover:bg-dashboard-surface/55"
                        >
                          <TableCell className="py-3.5 pl-5">
                            <div className="flex items-center gap-3">
                              <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-dashboard-surface">
                                <Image
                                  src={item.foto}
                                  alt={item.nama}
                                  fill
                                  className="object-cover object-top"
                                  unoptimized
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-foreground">
                                  {item.nama}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {item.jabatan}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-[13px] text-muted-foreground">
                            {item.bidang || "Pimpinan Inti"}
                          </TableCell>
                          <TableCell className="text-[13px]">
                            <p className="font-medium text-foreground">
                              {item.periode}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.cabangNama || "Pusat (DPP)"}
                            </p>
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                            #{item.urutan}
                          </TableCell>
                          <TableCell
                            className="pr-5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      aria-label={`Menu aksi pengurus: ${item.nama}`}
                                      className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                                    />
                                  }
                                >
                                  <MoreVertical
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  sideOffset={6}
                                  className="min-w-44 rounded-xl"
                                >
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg"
                                    onClick={() => setInspectorItem(item)}
                                  >
                                    <Eye className="size-4 shrink-0" />
                                    <span>Lihat Detail</span>
                                  </DropdownMenuItem>
                                  {itemCanManage && (
                                    <DropdownMenuItem
                                      className="cursor-pointer rounded-lg"
                                      onClick={(e) =>
                                        handleOpenEditStruktur(item, e)
                                      }
                                    >
                                      <Edit2 className="size-4 shrink-0" />
                                      <span>Edit Pengurus</span>
                                    </DropdownMenuItem>
                                  )}
                                  {itemCanManage && access.canDelete && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        variant="destructive"
                                        className="cursor-pointer rounded-lg"
                                        onClick={() =>
                                          setDeletingStrukturId(item.id)
                                        }
                                      >
                                        <Trash2 className="size-4 shrink-0" />
                                        <span>Hapus</span>
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* 4. Tab Panel: Periode Kepengurusan */}
      {activeTab === "periode" && (
        <div
          role="tabpanel"
          aria-label="Periode Kepengurusan"
          className="space-y-4"
        >
          <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
            <Table>
              <TableHeader className="bg-dashboard-surface/60 dark:bg-muted/30">
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="py-3.5 pl-5 text-[13px] font-medium text-muted-foreground">
                    Nama Periode
                  </TableHead>
                  <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
                    Masa Bakti
                  </TableHead>
                  <TableHead className="py-3.5 text-[13px] font-medium text-muted-foreground">
                    Wilayah / Cabang
                  </TableHead>
                  <TableHead className="py-3.5 text-center text-[13px] font-medium text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="py-3.5 pr-5 text-right text-[13px] font-medium text-muted-foreground">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/40">
                {isPeriodeLoading ? (
                  <SkeletonTableRows rows={5} columns={5} />
                ) : periodeList.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="py-16 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-dashboard-surface text-muted-foreground/70">
                          <Calendar className="size-5" aria-hidden="true" />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          Belum ada periode kepengurusan
                        </p>
                        <p className="max-w-sm text-[13px]">
                          Tambahkan periode kepengurusan terlebih dahulu untuk
                          mengelola susunan pengurus.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  periodeList.map((p) => {
                    const periodeCanManage = canManagePeriode(p);
                    return (
                      <TableRow
                        key={p.uuid}
                        className="border-0 transition-colors hover:bg-dashboard-surface/55"
                      >
                        <TableCell className="py-4 pl-5 text-[14px] font-semibold text-foreground">
                          {p.namaPeriode}
                        </TableCell>
                        <TableCell className="font-mono text-[13px] tabular-nums text-muted-foreground">
                          {p.tahunMulai} – {p.tahunSelesai}
                        </TableCell>
                        <TableCell className="text-[13px] text-muted-foreground">
                          {p.cabang?.namaCabang || "Pusat / Nasional (DPP)"}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <StatusDotPill
                              label={p.isAktif ? "Aktif" : "Nonaktif"}
                              tone={p.isAktif ? "positive" : "neutral"}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          {periodeCanManage && (
                            <div className="inline-flex items-center justify-end">
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      aria-label={`Menu aksi periode: ${p.namaPeriode}`}
                                      className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                                    />
                                  }
                                >
                                  <MoreVertical
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  sideOffset={6}
                                  className="min-w-44 rounded-xl"
                                >
                                  {!p.isAktif && (
                                    <DropdownMenuItem
                                      className="cursor-pointer rounded-lg text-emerald-700 focus:text-emerald-700 dark:text-emerald-400 dark:focus:text-emerald-400"
                                      onClick={() =>
                                        updatePeriode.mutate({
                                          uuid: p.uuid,
                                          values: { isAktif: true },
                                        })
                                      }
                                    >
                                      <CheckCircle2 className="size-4 shrink-0" />
                                      <span>Aktifkan Periode</span>
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg"
                                    onClick={() => {
                                      setEditingPeriode(p);
                                      setIsPeriodeDialogOpen(true);
                                    }}
                                  >
                                    <Edit2 className="size-4 shrink-0" />
                                    <span>Edit Periode</span>
                                  </DropdownMenuItem>
                                  {access.canDelete && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        variant="destructive"
                                        className="cursor-pointer rounded-lg"
                                        onClick={() =>
                                          setDeletingPeriodeTarget(p)
                                        }
                                      >
                                        <Trash2 className="size-4 shrink-0" />
                                        <span>Hapus Periode</span>
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* 5. Tab Panel: Master Bidang & Jabatan (DPP) */}
      {activeTab === "master" && access.canManageMaster ? (
        <MasterBidangJabatanTab
          bidangList={bidangList}
          jabatanList={jabatanList}
          isLoadingBidang={isBidangLoading}
          isLoadingJabang={isJabatanLoading}
          canDelete={access.canDelete}
        />
      ) : null}

      {/* Inspector Drawer */}
      <PengurusDetailDrawer
        item={inspectorItem}
        allItems={filteredItems}
        canManage={access.canManage}
        canManageItem={canManageItem}
        onClose={() => setInspectorItem(null)}
        onEdit={(item) => handleOpenEditStruktur(item)}
        onDelete={(id) => setDeletingStrukturId(id)}
        onNavigate={(nextItem) => setInspectorItem(nextItem)}
      />

      {/* Editor Slide-Over Struktur */}
      {access.canManage && (
        <PengurusEditorDialog
          open={isEditorOpen}
          onOpenChange={setIsEditorOpen}
          initialData={editingItem}
          defaultPeriodeUuid={
            selectedPeriodeUuid !== "ALL" ? selectedPeriodeUuid : undefined
          }
          periodeOptions={writablePeriodeList}
          jabatanOptions={jabatanList}
          bidangOptions={bidangList}
          anggotaOptions={anggotaList}
          atasanOptions={items}
          isSubmitting={createStruktur.isPending || updateStruktur.isPending}
          onSave={handleSaveStruktur}
        />
      )}

      {/* Editor Modal Periode */}
      {access.canManage && (
        <PeriodeEditorDialog
          open={isPeriodeDialogOpen}
          onOpenChange={setIsPeriodeDialogOpen}
          editingPeriode={editingPeriode}
          canSelectCabang={access.canSelectCabang}
          cabangOptions={cabangList}
          isSubmitting={createPeriode.isPending || updatePeriode.isPending}
          onSave={handleSavePeriode}
        />
      )}

      {/* Delete Struktur Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingStrukturId)}
        onOpenChange={(open) => !open && setDeletingStrukturId(null)}
        title="Hapus pengurus dari struktur?"
        description="Pengurus akan dikeluarkan dari susunan periode ini. Data keanggotaan anggota tetap tersimpan."
        confirmText={deleteStruktur.isPending ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={() => {
          void handleConfirmDeleteStruktur();
        }}
      />

      {/* Delete Periode Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingPeriodeTarget)}
        onOpenChange={(open) => !open && setDeletingPeriodeTarget(null)}
        title="Hapus periode kepengurusan?"
        description={`Apakah Anda yakin ingin menghapus periode "${deletingPeriodeTarget?.namaPeriode ?? ""}"?`}
        confirmText={
          deletePeriode.isPending ? "Menghapus..." : "Ya, Hapus Periode"
        }
        cancelText="Batal"
        variant="destructive"
        onConfirm={() => {
          void handleConfirmDeletePeriode();
        }}
      />
    </DashboardPageShell>
  );
}
