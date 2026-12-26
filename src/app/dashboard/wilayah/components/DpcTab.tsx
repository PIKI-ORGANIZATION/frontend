"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Link2,
  Building,
  Filter,
  Info,
  MoreVertical,
} from "lucide-react";
import { SkeletonTableRows } from "@/components/ui/skeleton-presets";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  DpcItem,
  DpcFormValues,
  MasterProvinsi,
  CabangItem,
} from "@/features/wilayah/types";
import {
  useDpcList,
  useCreateDpc,
  useUpdateDpc,
  useDeleteDpc,
  useTautkanCabang,
} from "@/features/wilayah/hooks/useWilayah";
import { WilayahAccess } from "@/lib/rbac";
import { DpcEditorDialog } from "./DpcEditorDialog";
import { LinkCabangDialog } from "./LinkCabangDialog";

interface DpcTabProps {
  masterProvinsi: MasterProvinsi[];
  cabangList: CabangItem[];
  allDpcList?: DpcItem[];
  access: WilayahAccess;
  onEditCabangProfile?: (cabangUuid: string) => void;
}

export function DpcTab({
  masterProvinsi,
  cabangList,
  allDpcList,
  access,
  onEditCabangProfile,
}: DpcTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProvinsi, setSelectedProvinsi] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: dpcResponse, isLoading } = useDpcList({
    search: access.scope !== "DPC" ? searchTerm : undefined,
    kode_provinsi:
      access.canFilterProvinsi && selectedProvinsi !== "ALL"
        ? selectedProvinsi
        : undefined,
    currentPage,
    pageSize,
    enabled: access.canViewDpc,
  });

  const dpcList = useMemo(() => dpcResponse?.data || [], [dpcResponse?.data]);
  const meta = dpcResponse?.meta || { total: 0, page: 1, limit: pageSize };

  const createDpcMutation = useCreateDpc();
  const updateDpcMutation = useUpdateDpc();
  const deleteDpcMutation = useDeleteDpc();
  const tautkanCabangMutation = useTautkanCabang();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDpc, setEditingDpc] = useState<DpcItem | null>(null);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkingDpc, setLinkingDpc] = useState<DpcItem | null>(null);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingDpc, setDeletingDpc] = useState<DpcItem | null>(null);

  const hasAnyAction =
    access.canManageCabangLink || access.canEditDpc || access.canDeleteDpc;
  const colSpan = hasAnyAction ? 6 : 5;

  const existingDpcCodes = useMemo(() => {
    const source = allDpcList && allDpcList.length > 0 ? allDpcList : dpcList;
    return new Set(source.map((d) => d.kode_kabupaten));
  }, [allDpcList, dpcList]);

  const provinsiFilterOptions = useMemo(() => {
    const sorted = [...masterProvinsi].sort(
      (a, b) => Number(a.kode_provinsi) - Number(b.kode_provinsi),
    );
    return [
      { value: "ALL", label: "Semua Provinsi" },
      ...sorted.map((p) => ({
        value: p.kode_provinsi,
        label: p.nama_provinsi,
        searchKey: p.nama_provinsi,
      })),
    ];
  }, [masterProvinsi]);

  const handleOpenAdd = () => {
    setEditingDpc(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: DpcItem) => {
    setEditingDpc(item);
    setEditorOpen(true);
  };

  const handleOpenLink = (item: DpcItem) => {
    setLinkingDpc(item);
    setLinkOpen(true);
  };

  const handleDelete = (item: DpcItem) => {
    setDeletingDpc(item);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDpc) return;
    await deleteDpcMutation.mutateAsync(deletingDpc.id);
    setDeletingDpc(null);
  };

  const handleSaveEditor = async (values: Partial<DpcFormValues>) => {
    if (editingDpc) {
      await updateDpcMutation.mutateAsync({ id: editingDpc.id, payload: values });
    } else if (values.kode_kabupaten) {
      await createDpcMutation.mutateAsync(values as DpcFormValues);
    }
    setEditorOpen(false);
  };

  const handleSaveLink = async (cabangUuid: string | null) => {
    if (!linkingDpc) return;

    if (!cabangUuid && linkingDpc.cabang?.uuid) {
      await tautkanCabangMutation.mutateAsync({
        cabangUuid: linkingDpc.cabang.uuid,
        dpcId: null,
      });
      setLinkOpen(false);
      return;
    }

    if (cabangUuid) {
      if (linkingDpc.cabang?.uuid && linkingDpc.cabang.uuid !== cabangUuid) {
        await tautkanCabangMutation.mutateAsync({
          cabangUuid: linkingDpc.cabang.uuid,
          dpcId: null,
        });
      }
      await tautkanCabangMutation.mutateAsync({
        cabangUuid,
        dpcId: linkingDpc.id,
      });
      setLinkOpen(false);
    }
  };

  const totalPages = Math.ceil(meta.total / pageSize) || 1;
  const showPagination =
    (access.scope !== "DPC" || meta.total > pageSize) && meta.total > 0;

  return (
    <div className="space-y-4">
      {access.scope === "DPD" && (
        <div className="flex items-start gap-3 rounded-2xl border border-black/[0.04] bg-card px-4 py-3.5 text-[13px] text-muted-foreground dark:border-transparent">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            Menampilkan seluruh DPC di wilayah provinsi Anda (hanya baca).
            Perubahan data DPC dikelola oleh DPP atau admin DPC terkait.
          </p>
        </div>
      )}

      {access.scope === "DPC" && (
        <div className="flex items-start gap-3 rounded-2xl border border-black/[0.04] bg-card px-4 py-3.5 text-[13px] text-muted-foreground dark:border-transparent">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            {access.canEditDpc
              ? "Menampilkan data DPC wilayah Anda. Anda dapat memperbarui nama ketua, nomor kontak, status kepengurusan, dan nomor SK."
              : "Menampilkan data DPC wilayah Anda (mode lihat saja)."}
          </p>
        </div>
      )}

      {/* Unified Elevated Table Card */}
      <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
        {access.scope !== "DPC" && (
          <div className="flex flex-col items-stretch justify-between gap-3 border-b border-border/50 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center max-w-xl">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Cari kabupaten, kota, atau nama ketua..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-10 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
                />
              </div>

              {access.canFilterProvinsi && (
                <div className="w-full sm:w-60 shrink-0">
                  <SearchableSelect
                    value={selectedProvinsi}
                    onValueChange={(val) => {
                      setSelectedProvinsi(val);
                      setCurrentPage(1);
                    }}
                    options={provinsiFilterOptions}
                    placeholder="Semua Provinsi"
                    searchPlaceholder="Cari provinsi..."
                    emptyMessage="Provinsi tidak ditemukan"
                    icon={<Filter className="h-4 w-4 text-muted-foreground" />}
                    triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px] font-medium hover:bg-muted/80"
                  />
                </div>
              )}
            </div>

            {access.canCreateDpc && (
              <Button
                type="button"
                onClick={handleOpenAdd}
                className="h-10 shrink-0 gap-2 rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah DPC</span>
              </Button>
            )}
          </div>
        )}

        <div
          role="region"
          aria-label="Tabel daftar DPC Kabupaten/Kota"
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <Table className="min-w-[820px]">
            <TableHeader className="sticky top-0 z-10 bg-dashboard-surface/75 dark:bg-muted/40">
              <TableRow className="border-b border-border/50 hover:bg-transparent">
                <TableHead className="h-11 px-4 first:pl-5 text-xs font-medium text-muted-foreground">
                  Kabupaten / Kota (DPC)
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Provinsi Induk
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Ketua / Kontak
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Status &amp; SK
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-medium text-muted-foreground">
                  Profil Cabang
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
              ) : dpcList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={colSpan} className="h-52 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface dark:bg-muted">
                        <Building className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        Belum ada data DPC
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {searchTerm || selectedProvinsi !== "ALL"
                          ? "Tidak ada DPC yang sesuai dengan filter pencarian."
                          : access.canCreateDpc
                            ? "Klik tombol Tambah DPC untuk membentuk DPC pertama."
                            : "Belum ada DPC yang terdaftar di cakupan wilayah Anda."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                dpcList.map((item) => {
                  const statusLabel = item.keterangan || "Definitif";
                  const isDefinitif = statusLabel.toLowerCase() === "definitif";

                  return (
                    <TableRow
                      key={item.id}
                      className="border-b border-border/40 last:border-b-0 hover:bg-dashboard-surface/55 dark:hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="px-4 py-3.5 first:pl-5">
                        <span className="text-[14px] font-medium text-foreground">
                          DPC {item.dpc}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <span className="text-[13.5px] text-foreground/85">
                          {item.dpd || "-"}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        {item.pengurus || item.no_handphone ? (
                          <div className="space-y-0.5">
                            <div className="text-[13.5px] font-medium text-foreground">
                              {item.pengurus || "-"}
                            </div>
                            {item.no_handphone && (
                              <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                {item.no_handphone}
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
                          {item.penerbitan_sk && (
                            <div className="font-mono text-xs tabular-nums text-muted-foreground">
                              {item.penerbitan_sk}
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
                                    aria-label={`Menu aksi DPC: ${item.dpc}`}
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
                                {item.cabang?.uuid &&
                                  onEditCabangProfile &&
                                  (access.canManageCabangLink ||
                                    access.canEditSelfCabang) && (
                                    <DropdownMenuItem
                                      className="cursor-pointer rounded-lg text-[13px]"
                                      onClick={() =>
                                        onEditCabangProfile(item.cabang!.uuid)
                                      }
                                    >
                                      <Building className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Edit Profil Cabang</span>
                                    </DropdownMenuItem>
                                  )}
                                {access.canManageCabangLink && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenLink(item)}
                                  >
                                    <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Ubah Tautan Cabang</span>
                                  </DropdownMenuItem>
                                )}
                                {access.canEditDpc && (
                                  <DropdownMenuItem
                                    className="cursor-pointer rounded-lg text-[13px]"
                                    onClick={() => handleOpenEdit(item)}
                                  >
                                    <Edit2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Edit DPC</span>
                                  </DropdownMenuItem>
                                )}
                                {access.canDeleteDpc && (
                                  <>
                                    {(access.canManageCabangLink ||
                                      access.canEditDpc) && (
                                      <DropdownMenuSeparator />
                                    )}
                                    <DropdownMenuItem
                                      variant="destructive"
                                      className="cursor-pointer rounded-lg text-[13px]"
                                      onClick={() => handleDelete(item)}
                                    >
                                      <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Nonaktifkan DPC</span>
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
      {(access.canCreateDpc || access.canEditDpc) && (
        <DpcEditorDialog
          open={editorOpen}
          onOpenChange={setEditorOpen}
          dpc={editingDpc}
          masterProvinsi={masterProvinsi}
          existingDpcCodes={existingDpcCodes}
          onSave={handleSaveEditor}
          isSubmitting={
            createDpcMutation.isPending || updateDpcMutation.isPending
          }
        />
      )}

      {access.canManageCabangLink && linkingDpc && (
        <LinkCabangDialog
          open={linkOpen}
          onOpenChange={setLinkOpen}
          targetType="DPC"
          targetId={linkingDpc.id}
          targetName={`DPC ${linkingDpc.dpc}`}
          currentCabangUuid={linkingDpc.cabang?.uuid || null}
          cabangList={cabangList}
          onSave={handleSaveLink}
          isSubmitting={tautkanCabangMutation.isPending}
        />
      )}

      {access.canDeleteDpc && (
        <ConfirmDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          title="Nonaktifkan DPC"
          description={`Apakah Anda yakin ingin menonaktifkan DPC ${deletingDpc?.dpc}? Data ini akan dinonaktifkan dari struktur kepengurusan aktif.`}
          confirmText="Ya, Nonaktifkan"
          cancelText="Batal"
          variant="destructive"
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
