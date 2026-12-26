"use client";

import React, { useState, useMemo } from "react";
import {
  Building,
  Link2,
  Search,
  Loader2,
  Plus,
  Edit2,
  Trash2,
  MoreVertical,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SkeletonTableRows } from "@/components/ui/skeleton-presets";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  CabangItem,
  CabangFormValues,
  DpdItem,
  DpcItem,
  MasterProvinsi,
} from "@/features/wilayah/types";
import {
  useCreateCabang,
  useUpdateCabang,
  useDeleteCabang,
  useTautkanCabang,
} from "@/features/wilayah/hooks/useWilayah";
import { CabangEditorDialog } from "./CabangEditorDialog";
import { WilayahAccess } from "@/lib/rbac";

interface CabangTabProps {
  cabangList: CabangItem[];
  dpdList: DpdItem[];
  dpcList: DpcItem[];
  masterProvinsi: MasterProvinsi[];
  isLoading: boolean;
  access?: WilayahAccess;
  ownCabangId?: string | null;
  onEditCabangProfile?: (cabangUuid: string) => void;
}

const TINGKAT_ORGANISASI_OPTIONS = [
  { value: "NONE", label: "Lepaskan Tautan (Tanpa Wilayah)" },
  { value: "DPD", label: "Tingkat Daerah / Provinsi (DPD)" },
  { value: "DPC", label: "Tingkat Cabang / Kab-Kota (DPC)" },
];

export function CabangTab({
  cabangList,
  dpdList,
  dpcList,
  masterProvinsi,
  isLoading,
  access,
  ownCabangId = null,
  onEditCabangProfile,
}: CabangTabProps) {
  const canCreateCabang = access?.canCreateCabang ?? true;
  const canDeleteCabang = access?.canDeleteCabang ?? true;
  const canManageCabangLink = access?.canManageCabangLink ?? true;
  const canEditSelfCabang = access?.canEditSelfCabang ?? true;
  const [searchTerm, setSearchTerm] = useState("");
  const [profileFilter, setProfileFilter] = useState<
    "ALL" | "COMPLETE" | "BASIC"
  >("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedCabang, setSelectedCabang] = useState<CabangItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [linkType, setLinkType] = useState<"NONE" | "DPD" | "DPC">("NONE");
  const [targetId, setTargetId] = useState<string>("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCabang, setEditingCabang] = useState<CabangItem | null>(null);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingCabang, setDeletingCabang] = useState<CabangItem | null>(null);

  const createCabangMutation = useCreateCabang();
  const updateCabangMutation = useUpdateCabang();
  const deleteCabangMutation = useDeleteCabang();
  const tautkanCabangMutation = useTautkanCabang();

  const safeCabangList = useMemo(
    () => (Array.isArray(cabangList) ? cabangList : []),
    [cabangList],
  );

  const filteredCabang = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return safeCabangList.filter((c) => {
      if (profileFilter === "COMPLETE" && !c.isProfileComplete) return false;
      if (profileFilter === "BASIC" && c.isProfileComplete) return false;
      return (
        !q ||
        c.namaCabang.toLowerCase().includes(q) ||
        c.provinsi.toLowerCase().includes(q) ||
        c.kabupatenKota.toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
      );
    });
  }, [safeCabangList, searchTerm, profileFilter]);

  const totalPages = Math.ceil(filteredCabang.length / pageSize) || 1;
  const paginatedCabang = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCabang.slice(start, start + pageSize);
  }, [filteredCabang, currentPage, pageSize]);

  const dpdOptions = useMemo(() => {
    const usedDpdIds = new Set(
      safeCabangList
        .filter((c) => c.dpdId && c.uuid !== selectedCabang?.uuid)
        .map((c) => c.dpdId as string),
    );

    const sorted = [...dpdList]
      .filter(
        (d) =>
          !usedDpdIds.has(d.id) &&
          (!d.cabang || d.cabang.uuid === selectedCabang?.uuid),
      )
      .sort((a, b) => Number(a.kodeProvinsi) - Number(b.kodeProvinsi));

    return sorted.map((d) => ({
      value: d.id,
      label: `DPD ${d.dpd}`,
      searchKey: `DPD ${d.dpd}`,
    }));
  }, [dpdList, safeCabangList, selectedCabang?.uuid]);

  const dpcOptions = useMemo(() => {
    const usedDpcIds = new Set(
      safeCabangList
        .filter((c) => c.dpcId && c.uuid !== selectedCabang?.uuid)
        .map((c) => c.dpcId as number),
    );

    const sorted = [...dpcList]
      .filter(
        (d) =>
          !usedDpcIds.has(d.id) &&
          (!d.cabang || d.cabang.uuid === selectedCabang?.uuid),
      )
      .sort((a, b) => {
        const p = Number(a.kode_provinsi) - Number(b.kode_provinsi);
        if (p !== 0) return p;
        return Number(a.kode_kabupaten) - Number(b.kode_kabupaten);
      });

    return sorted.map((d) => ({
      value: String(d.id),
      label: `DPC ${d.dpc} (${d.dpd})`,
      searchKey: `DPC ${d.dpc} ${d.dpd}`,
    }));
  }, [dpcList, safeCabangList, selectedCabang?.uuid]);

  const handleOpenAdd = () => {
    setEditingCabang(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (cabang: CabangItem) => {
    if (onEditCabangProfile) {
      onEditCabangProfile(cabang.uuid);
      return;
    }
    setEditingCabang(cabang);
    setEditorOpen(true);
  };

  const handleOpenDelete = (cabang: CabangItem) => {
    setDeletingCabang(cabang);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCabang) return;
    await deleteCabangMutation.mutateAsync(deletingCabang.uuid);
    setDeletingCabang(null);
  };

  const handleSaveEditor = async (values: CabangFormValues) => {
    if (editingCabang) {
      await updateCabangMutation.mutateAsync({
        uuid: editingCabang.uuid,
        payload: values,
      });
    } else {
      await createCabangMutation.mutateAsync(values);
    }
    setEditorOpen(false);
  };

  const handleOpenManageLink = (cabang: CabangItem) => {
    setSelectedCabang(cabang);
    if (cabang.dpdId) {
      setLinkType("DPD");
      setTargetId(cabang.dpdId);
    } else if (cabang.dpcId) {
      setLinkType("DPC");
      setTargetId(String(cabang.dpcId));
    } else {
      setLinkType("NONE");
      setTargetId("");
    }
    setDialogOpen(true);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCabang) return;

    if (linkType === "NONE") {
      await tautkanCabangMutation.mutateAsync({
        cabangUuid: selectedCabang.uuid,
        dpdId: null,
        dpcId: null,
      });
    } else if (linkType === "DPD") {
      await tautkanCabangMutation.mutateAsync({
        cabangUuid: selectedCabang.uuid,
        dpdId: targetId || null,
        dpcId: null,
      });
    } else if (linkType === "DPC") {
      await tautkanCabangMutation.mutateAsync({
        cabangUuid: selectedCabang.uuid,
        dpdId: null,
        dpcId: targetId ? Number(targetId) : null,
      });
    }

    setDialogOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
        <div className="flex flex-col items-stretch justify-between gap-3 border-b border-border/50 px-5 py-4 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center flex-1">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Cari profil cabang, provinsi, kota, email..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-10 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
              />
            </div>

            <div className="w-full sm:w-48">
              <SearchableSelect
                value={profileFilter}
                onValueChange={(v) => {
                  setProfileFilter(v as "ALL" | "COMPLETE" | "BASIC");
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "Semua Status Profil" },
                  { value: "COMPLETE", label: "Profil Lengkap" },
                  { value: "BASIC", label: "Profil Dasar" },
                ]}
                placeholder="Semua Status Profil"
                searchPlaceholder="Cari status..."
                triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] font-medium hover:bg-muted/80"
              />
            </div>
          </div>

          {canCreateCabang && (
            <Button
              type="button"
              onClick={handleOpenAdd}
              className="h-10 shrink-0 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Profil Cabang</span>
            </Button>
          )}
        </div>

        <div
          role="region"
          aria-label="Tabel daftar profil cabang"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[780px]">
            <TableHeader className="sticky top-0 z-10 bg-dashboard-surface/75 dark:bg-muted/40">
              <TableRow className="border-b border-border/50 hover:bg-transparent">
                <TableHead className="h-11 px-4 first:pl-5 text-xs font-medium text-muted-foreground">
                  Nama Profil Cabang
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Lokasi &amp; Domisili
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Status Publik
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Tautan Kepengurusan
                </TableHead>
                <TableHead className="h-11 px-4 last:pr-5 text-right text-xs font-medium text-muted-foreground">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <SkeletonTableRows rows={6} columns={5} />
              ) : filteredCabang.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-52 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface dark:bg-muted">
                        <Building className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        Tidak ada profil cabang ditemukan
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {searchTerm
                          ? "Coba sesuaikan kata kunci pencarian Anda."
                          : "Klik tombol Tambah Profil Cabang untuk membuat profil cabang pertama."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCabang.map((item) => {
                  const linkedDpd = item.dpdId
                    ? dpdList.find((d) => d.id === item.dpdId)
                    : null;
                  const linkedDpc = item.dpcId
                    ? dpcList.find((d) => d.id === item.dpcId)
                    : null;
                  const isActive = item.statusCabang === "ACTIVE";

                  const canEditRow =
                    canManageCabangLink ||
                    (canEditSelfCabang && item.uuid === ownCabangId);
                  const canDeleteRow = canDeleteCabang && isActive;

                  return (
                    <TableRow
                      key={item.uuid}
                      className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 dark:hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="px-4 py-3.5 first:pl-5">
                        <div className="text-[14px] font-medium text-foreground">
                          {item.namaCabang}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {item.email || "Email cabang belum diisi"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="text-[13.5px] font-medium text-foreground">
                          {item.kabupatenKota}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {item.provinsi}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <StatusDotPill
                          label={
                            !isActive
                              ? "Nonaktif"
                              : item.isProfileComplete
                                ? "Profil Lengkap"
                                : "Profil Dasar"
                          }
                          tone={
                            !isActive
                              ? "danger"
                              : item.isProfileComplete
                                ? "positive"
                                : "neutral"
                          }
                        />
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {item.dpdId ? (
                          <StatusDotPill
                            label={`DPD ${linkedDpd?.dpd || item.dpdRef?.dpd || "Provinsi"}`}
                            tone="info"
                          />
                        ) : item.dpcId ? (
                          <StatusDotPill
                            label={`DPC ${linkedDpc?.dpc || item.dpcRef?.dpc || "Kabupaten/Kota"}`}
                            tone="info"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground/75">
                            Belum tertaut
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5 last:pr-5 text-right">
                        {(canManageCabangLink || canEditRow || canDeleteRow) && (
                          <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Menu aksi cabang: ${item.namaCabang}`}
                                    className="h-8 w-8 shrink-0 rounded-full cursor-pointer text-muted-foreground hover:bg-dashboard-surface hover:text-foreground dark:hover:bg-muted"
                                  />
                                }
                              >
                                <MoreVertical className="h-4 w-4" aria-hidden="true" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                sideOffset={6}
                                className="min-w-44 rounded-xl p-1"
                              >
                                {canManageCabangLink && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenManageLink(item)}
                                  >
                                    <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Atur Tautan Wilayah</span>
                                  </DropdownMenuItem>
                                )}
                                {canEditRow && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenEdit(item)}
                                  >
                                    <Edit2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Edit Profil Cabang</span>
                                  </DropdownMenuItem>
                                )}
                                {canDeleteRow && (
                                  <>
                                    {(canManageCabangLink || canEditRow) && (
                                      <DropdownMenuSeparator />
                                    )}
                                    <DropdownMenuItem
                                      variant="destructive"
                                      className="cursor-pointer rounded-lg text-[13px]"
                                      onClick={() => handleOpenDelete(item)}
                                    >
                                      <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Nonaktifkan Cabang</span>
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

        {filteredCabang.length > 0 && (
          <div className="border-t border-border/50 px-5 py-3.5">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredCabang.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              isFetching={isLoading}
            />
          </div>
        )}
      </section>

      {/* Slide-Over Drawer Tambah / Edit Profil Cabang */}
      <CabangEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        cabang={editingCabang}
        cabangList={safeCabangList}
        dpdList={dpdList}
        dpcList={dpcList}
        masterProvinsi={masterProvinsi}
        isSuperAdmin={canManageCabangLink}
        onSave={handleSaveEditor}
        isSubmitting={
          createCabangMutation.isPending || updateCabangMutation.isPending
        }
      />

      {/* Focused Center Modal Atur Tautan Cabang */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Atur Tautan: {selectedCabang?.namaCabang}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Tautkan profil cabang publik ini ke struktur kepengurusan DPD
              (Provinsi) atau DPC (Kabupaten/Kota).
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleSaveLink} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label
                htmlFor="linkType-select"
                className="text-[13px] font-medium text-foreground"
              >
                Tingkat Organisasi
              </Label>
              <SearchableSelect
                id="linkType-select"
                value={linkType}
                onValueChange={(val) => {
                  setLinkType(val as "NONE" | "DPD" | "DPC");
                  setTargetId("");
                }}
                options={TINGKAT_ORGANISASI_OPTIONS}
                placeholder="Pilih tingkat..."
                searchPlaceholder="Cari tingkat..."
                triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px]"
              />
            </div>

            {linkType === "DPD" && (
              <div className="space-y-2">
                <Label
                  htmlFor="select-dpd-target"
                  className="text-[13px] font-medium text-foreground"
                >
                  Pilih DPD (Provinsi)
                </Label>
                <SearchableSelect
                  id="select-dpd-target"
                  value={targetId}
                  onValueChange={(val) => setTargetId(val)}
                  options={dpdOptions}
                  placeholder="Pilih DPD yang belum tertaut..."
                  searchPlaceholder="Cari nama provinsi / DPD..."
                  emptyMessage="Semua DPD sudah tertaut atau tidak ditemukan"
                  triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px]"
                />
              </div>
            )}

            {linkType === "DPC" && (
              <div className="space-y-2">
                <Label
                  htmlFor="select-dpc-target"
                  className="text-[13px] font-medium text-foreground"
                >
                  Pilih DPC (Kabupaten/Kota)
                </Label>
                <SearchableSelect
                  id="select-dpc-target"
                  value={targetId}
                  onValueChange={(val) => setTargetId(val)}
                  options={dpcOptions}
                  placeholder="Pilih DPC yang belum tertaut..."
                  searchPlaceholder="Cari kabupaten/kota / DPC..."
                  emptyMessage="Semua DPC sudah tertaut atau tidak ditemukan"
                  triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px]"
                />
              </div>
            )}

            <DialogFooter className="gap-2 pt-3 sm:gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                disabled={tautkanCabangMutation.isPending}
                className="h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={
                  tautkanCabangMutation.isPending ||
                  (linkType !== "NONE" && !targetId)
                }
                aria-busy={tautkanCabangMutation.isPending}
                className="h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                {tautkanCabangMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Simpan Perubahan</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Nonaktifkan Profil Cabang"
        description={`Apakah Anda yakin ingin menonaktifkan profil cabang "${deletingCabang?.namaCabang}"? Status cabang akan diubah menjadi Nonaktif.`}
        confirmText="Ya, Nonaktifkan"
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
