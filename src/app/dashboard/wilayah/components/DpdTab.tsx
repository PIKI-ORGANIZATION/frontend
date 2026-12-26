"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Building2,
  Filter,
  Info,
  MoreVertical,
  X,
} from "lucide-react";
import { SkeletonTableRows } from "@/components/ui/skeleton-presets";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  DpdItem,
  DpdFormValues,
  MasterProvinsi,
} from "@/features/wilayah/types";
import {
  useDpdList,
  useCreateDpd,
  useUpdateDpd,
  useDeleteDpd,
} from "@/features/wilayah/hooks/useWilayah";
import { WilayahAccess } from "@/lib/rbac";
import { useDebounce } from "@/hooks/useDebounce";
import { DpdEditorDialog } from "./DpdEditorDialog";

interface DpdTabProps {
  masterProvinsi: MasterProvinsi[];
  allDpdList?: DpdItem[];
  access: WilayahAccess;
  onEditCabangProfile?: (cabangUuid: string) => void;
}

const STATUS_SK_OPTIONS = [
  { value: "ALL", label: "Semua Status SK" },
  { value: "DEFINITIF", label: "Definitif" },
  { value: "CARETAKER", label: "Caretaker" },
];

const PROFIL_STATUS_OPTIONS = [
  { value: "ALL", label: "Semua Profil" },
  { value: "complete", label: "Profil Lengkap" },
  { value: "incomplete", label: "Profil Dasar" },
];

export function DpdTab({
  masterProvinsi,
  allDpdList,
  access,
  onEditCabangProfile,
}: DpdTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedProfile, setSelectedProfile] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: dpdResponse, isLoading } = useDpdList({
    search: access.scope === "DPP" ? debouncedSearch : undefined,
    status:
      access.scope === "DPP" && selectedStatus !== "ALL"
        ? selectedStatus
        : undefined,
    profileStatus:
      access.scope === "DPP" && selectedProfile !== "ALL"
        ? selectedProfile
        : undefined,
    currentPage,
    pageSize,
    enabled: access.canViewDpd,
  });

  const hasActiveFilters =
    searchTerm.length > 0 ||
    selectedStatus !== "ALL" ||
    selectedProfile !== "ALL";

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedStatus("ALL");
    setSelectedProfile("ALL");
    setCurrentPage(1);
  };

  const dpdList = useMemo(() => dpdResponse?.data || [], [dpdResponse?.data]);
  const meta = dpdResponse?.meta || { total: 0, page: 1, limit: pageSize };

  const createDpdMutation = useCreateDpd();
  const updateDpdMutation = useUpdateDpd();
  const deleteDpdMutation = useDeleteDpd();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDpd, setEditingDpd] = useState<DpdItem | null>(null);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingDpd, setDeletingDpd] = useState<DpdItem | null>(null);

  const canEditProfile = Boolean(
    onEditCabangProfile &&
      (access.scope === "DPP" ||
        (access.scope === "DPD" && access.canEditSelfCabang)),
  );
  const hasAnyAction = canEditProfile || access.canEditDpd || access.canDeleteDpd;
  const colSpan = hasAnyAction ? 5 : 4;

  const existingDpdCodes = useMemo(() => {
    const source = allDpdList && allDpdList.length > 0 ? allDpdList : dpdList;
    return new Set(source.map((d) => d.kodeProvinsi));
  }, [allDpdList, dpdList]);

  const handleOpenAdd = () => {
    setEditingDpd(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: DpdItem) => {
    setEditingDpd(item);
    setEditorOpen(true);
  };

  const handleDelete = (item: DpdItem) => {
    setDeletingDpd(item);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDpd) return;
    await deleteDpdMutation.mutateAsync(deletingDpd.id);
    setDeletingDpd(null);
  };

  const handleSaveEditor = async (values: Partial<DpdFormValues>) => {
    if (editingDpd) {
      await updateDpdMutation.mutateAsync({ id: editingDpd.id, payload: values });
    } else if (values.kodeProvinsi) {
      await createDpdMutation.mutateAsync(values as DpdFormValues);
    }
    setEditorOpen(false);
  };

  const totalPages = Math.ceil(meta.total / pageSize) || 1;
  const showPagination =
    (access.scope === "DPP" || meta.total > pageSize) && meta.total > 0;

  return (
    <div className="space-y-4">
      {access.scope !== "DPP" && (
        <div className="flex items-start gap-3 rounded-2xl border border-black/[0.04] bg-card px-4 py-3.5 text-[13px] text-muted-foreground dark:border-transparent">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            {access.canEditDpd
              ? "Menampilkan data DPD wilayah Anda. Anda dapat memperbarui nama ketua, nomor kontak, status kepengurusan, dan nomor SK."
              : "Menampilkan data DPD wilayah Anda (mode lihat saja)."}
          </p>
        </div>
      )}

      {/* Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
        {access.scope === "DPP" && (
          <div className="flex flex-col items-stretch justify-between gap-3 border-b border-border/50 px-5 py-4 @2xl:flex-row @2xl:items-center">
            <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
              <div className="relative w-full @lg:w-64">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Cari provinsi, nama ketua..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-10 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
                />
              </div>

              <div className="w-full sm:w-44">
                <SearchableSelect
                  value={selectedStatus}
                  onValueChange={(val) => {
                    setSelectedStatus(val);
                    setCurrentPage(1);
                  }}
                  options={STATUS_SK_OPTIONS}
                  placeholder="Semua Status SK"
                  searchPlaceholder="Cari status..."
                  icon={<Filter className="h-4 w-4 text-muted-foreground" />}
                  triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] font-medium hover:bg-muted/80"
                />
              </div>

              <div className="w-full sm:w-44">
                <SearchableSelect
                  value={selectedProfile}
                  onValueChange={(val) => {
                    setSelectedProfile(val);
                    setCurrentPage(1);
                  }}
                  options={PROFIL_STATUS_OPTIONS}
                  placeholder="Semua Profil"
                  searchPlaceholder="Cari status profil..."
                  triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] font-medium hover:bg-muted/80"
                />
              </div>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetFilters}
                  className="h-10 rounded-xl px-3 text-[13px] font-medium text-muted-foreground hover:bg-dashboard-surface hover:text-foreground cursor-pointer"
                >
                  <span>Reset</span>
                  <X className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>

            {access.canCreateDpd && (
              <Button
                type="button"
                onClick={handleOpenAdd}
                className="h-10 shrink-0 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah DPD</span>
              </Button>
            )}
          </div>
        )}

        <div
          role="region"
          aria-label="Tabel daftar DPD Provinsi"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[740px]">
            <TableHeader className="sticky top-0 z-10 bg-dashboard-surface/75 dark:bg-muted/40">
              <TableRow className="border-b border-border/50 hover:bg-transparent">
                <TableHead className="h-11 px-4 first:pl-5 text-xs font-medium text-muted-foreground">
                  Provinsi (DPD)
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Ketua / Kontak
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Status &amp; SK
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Kelengkapan Profil
                </TableHead>
                {hasAnyAction && (
                  <TableHead className="h-11 px-4 last:pr-5 text-right text-xs font-medium text-muted-foreground">
                    Aksi
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <SkeletonTableRows rows={6} columns={colSpan} />
              ) : dpdList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={colSpan} className="h-52 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface dark:bg-muted">
                        <Building2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        Belum ada data DPD
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {hasActiveFilters
                          ? "Tidak ada DPD yang sesuai dengan filter pencarian."
                          : access.canCreateDpd
                            ? "Klik tombol Tambah DPD untuk membentuk DPD pertama."
                            : "Data DPD wilayah Anda belum tersedia."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                dpdList.map((item) => {
                  const rawStatus = (item.keterangan || "Definitif").trim();
                  const isCaretaker = rawStatus
                    .toLowerCase()
                    .includes("caretaker");
                  const isDefinitif = !isCaretaker;
                  const statusLabel = isCaretaker ? "Caretaker" : "Definitif";

                  return (
                    <TableRow
                      key={item.id}
                      className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 dark:hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="px-4 py-3.5 first:pl-5">
                        <span className="text-[14px] font-medium text-foreground">
                          DPD {item.dpd}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {item.pengurus || item.noHandphone ? (
                          <div className="space-y-0.5">
                            <div className="text-[13.5px] font-medium text-foreground">
                              {item.pengurus || "-"}
                            </div>
                            {item.noHandphone && (
                              <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                {item.noHandphone}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[13px] text-muted-foreground/70">
                            Belum diisi
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="space-y-1">
                          <StatusDotPill
                            label={statusLabel}
                            tone={isDefinitif ? "info" : "warning"}
                          />
                          {item.penerbitanSk && (
                            <div className="font-mono text-xs tabular-nums text-muted-foreground">
                              {item.penerbitanSk}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {item.cabang ? (
                          <StatusDotPill
                            label={
                              item.cabang.isProfileComplete
                                ? "Profil Lengkap"
                                : "Profil Dasar"
                            }
                            tone={
                              item.cabang.isProfileComplete
                                ? "positive"
                                : "neutral"
                            }
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground/75">
                            Belum tersedia
                          </span>
                        )}
                      </TableCell>

                      {hasAnyAction && (
                        <TableCell className="px-4 py-3.5 last:pr-5 text-right">
                          <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Menu aksi DPD: ${item.dpd}`}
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
                                {item.cabang?.uuid && canEditProfile && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() =>
                                      onEditCabangProfile?.(item.cabang!.uuid)
                                    }
                                  >
                                    <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Edit Profil (Visi &amp; Kontak)</span>
                                  </DropdownMenuItem>
                                )}
                                {access.canEditDpd && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenEdit(item)}
                                  >
                                    <Edit2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Edit Info DPD</span>
                                  </DropdownMenuItem>
                                )}
                                {access.canDeleteDpd && (
                                  <>
                                    {(canEditProfile || access.canEditDpd) && (
                                      <DropdownMenuSeparator />
                                    )}
                                    <DropdownMenuItem
                                      variant="destructive"
                                      className="cursor-pointer rounded-lg text-[13px]"
                                      onClick={() => handleDelete(item)}
                                    >
                                      <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Nonaktifkan DPD</span>
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {showPagination && (
          <div className="border-t border-border/50 px-5 py-3.5">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={meta.total}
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

      {/* Dialogs */}
      {(access.canCreateDpd || access.canEditDpd) && (
        <DpdEditorDialog
          open={editorOpen}
          onOpenChange={setEditorOpen}
          dpd={editingDpd}
          masterProvinsi={masterProvinsi}
          existingDpdCodes={existingDpdCodes}
          onSave={handleSaveEditor}
          isSubmitting={
            createDpdMutation.isPending || updateDpdMutation.isPending
          }
        />
      )}

      {access.canDeleteDpd && (
        <ConfirmDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          title="Nonaktifkan DPD"
          description={`Apakah Anda yakin ingin menonaktifkan DPD ${deletingDpd?.dpd}? Data ini akan dinonaktifkan dari struktur kepengurusan aktif.`}
          confirmText="Ya, Nonaktifkan"
          cancelText="Batal"
          variant="destructive"
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
