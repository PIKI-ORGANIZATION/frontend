"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Edit2,
  Loader2,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  Unlink,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonTablePage } from "@/components/ui/skeleton-presets";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  useAdminBidangProfesiList,
  useCreateMasterPekerjaan,
  useDeleteMasterPekerjaan,
  usePekerjaanOptions,
  useUpdateMasterPekerjaan,
} from "@/hooks/api/useBidangProfesi";
import { extractCmsErrorMessage } from "@/lib/cms";
import { cn } from "@/lib/utils";
import type { PekerjaanOption } from "@/types/cms";

type MappingFilter = "ALL" | "MAPPED" | "UNMAPPED";

const UNMAPPED_SENTINEL = "__UNMAPPED__";

interface MasterPekerjaanTabProps {
  canManage: boolean;
  createOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
}

export function MasterPekerjaanTab({
  canManage,
  createOpen,
  onCreateOpenChange,
}: MasterPekerjaanTabProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<MappingFilter>("ALL");

  const [editTarget, setEditTarget] = useState<PekerjaanOption | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PekerjaanOption | null>(
    null,
  );

  // Dialog form state
  const [nama, setNama] = useState("");
  const [bidangValue, setBidangValue] = useState(UNMAPPED_SENTINEL);
  const [namaError, setNamaError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pekerjaanQuery = usePekerjaanOptions();
  const bidangListQuery = useAdminBidangProfesiList({
    fixed: "all",
    pageSize: 100,
  });

  const createMutation = useCreateMasterPekerjaan();
  const updateMutation = useUpdateMasterPekerjaan();
  const deleteMutation = useDeleteMasterPekerjaan();

  const options = useMemo(
    () => pekerjaanQuery.data ?? [],
    [pekerjaanQuery.data],
  );
  const bidangList = useMemo(
    () => bidangListQuery.data?.items ?? [],
    [bidangListQuery.data?.items],
  );

  const bidangSelectItems = useMemo(() => {
    const map: Record<string, string> = {
      [UNMAPPED_SENTINEL]: "Belum dipetakan ke bidang profesi",
    };
    for (const b of bidangList) {
      map[b.uuid] = b.nama;
    }
    return map;
  }, [bidangList]);

  const counts = useMemo(() => {
    let mapped = 0;
    let unmapped = 0;
    for (const item of options) {
      if (item.bidangProfesiUuid) mapped += 1;
      else unmapped += 1;
    }
    return { total: options.length, mapped, unmapped };
  }, [options]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return options.filter((item) => {
      if (filterMode === "MAPPED" && !item.bidangProfesiUuid) return false;
      if (filterMode === "UNMAPPED" && item.bidangProfesiUuid) return false;
      if (q) {
        const matchNama = item.nama.toLowerCase().includes(q);
        const matchBidang =
          item.bidangProfesi?.nama.toLowerCase().includes(q) ?? false;
        return matchNama || matchBidang;
      }
      return true;
    });
  }, [options, filterMode, search]);

  const isDialogOpen = createOpen || Boolean(editTarget);
  const isEditing = Boolean(editTarget);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const [prevDialogKey, setPrevDialogKey] = useState<string>("closed");
  const currentDialogKey = editTarget
    ? `edit:${editTarget.uuid}`
    : createOpen
      ? "create"
      : "closed";

  if (currentDialogKey !== prevDialogKey) {
    setPrevDialogKey(currentDialogKey);
    if (editTarget) {
      setNama(editTarget.nama);
      setBidangValue(editTarget.bidangProfesiUuid || UNMAPPED_SENTINEL);
      setNamaError(null);
      setSubmitError(null);
    } else if (createOpen) {
      setNama("");
      setBidangValue(UNMAPPED_SENTINEL);
      setNamaError(null);
      setSubmitError(null);
    }
  }

  const closeDialog = () => {
    if (isSaving) return;
    onCreateOpenChange(false);
    setEditTarget(null);
    setNamaError(null);
    setSubmitError(null);
  };

  const validateNama = (val: string): string | null => {
    const trimmed = val.trim();
    if (!trimmed) return "Nama pekerjaan wajib diisi.";
    if (trimmed.length < 2) return "Nama pekerjaan minimal 2 karakter.";
    if (trimmed.length > 120) return "Nama pekerjaan maksimal 120 karakter.";
    return null;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const err = validateNama(nama);
    if (err) {
      setNamaError(err);
      document.getElementById("master-pekerjaan-nama")?.focus();
      return;
    }

    const mappedUuid =
      bidangValue === UNMAPPED_SENTINEL ? null : bidangValue;

    if (editTarget) {
      updateMutation.mutate(
        {
          uuid: editTarget.uuid,
          values: {
            nama: nama.trim(),
            bidangProfesiUuid: mappedUuid,
          },
        },
        {
          onSuccess: () => {
            toast.success("Master pekerjaan berhasil diperbarui");
            closeDialog();
          },
          onError: (mutationErr) => {
            const msg = extractCmsErrorMessage(
              mutationErr,
              "Gagal memperbarui master pekerjaan.",
            );
            setSubmitError(msg);
          },
        },
      );
      return;
    }

    createMutation.mutate(
      {
        nama: nama.trim(),
        bidangProfesiUuid: mappedUuid,
      },
      {
        onSuccess: () => {
          toast.success(`"${nama.trim()}" berhasil ditambahkan`);
          closeDialog();
        },
        onError: (mutationErr) => {
          const msg = extractCmsErrorMessage(
            mutationErr,
            "Gagal menambahkan master pekerjaan.",
          );
          setSubmitError(msg);
        },
      },
    );
  };

  const handleUnmap = (item: PekerjaanOption) => {
    updateMutation.mutate(
      {
        uuid: item.uuid,
        values: { bidangProfesiUuid: null },
      },
      {
        onSuccess: () => {
          toast.success(`"${item.nama}" dilepas dari bidang profesi`);
        },
        onError: (err) => {
          toast.error(
            extractCmsErrorMessage(
              err,
              "Gagal melepas pemetaan bidang profesi.",
            ),
          );
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteMutation.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`"${target.nama}" berhasil dihapus`);
        setDeleteTarget(null);
      },
      onError: (err) => {
        toast.error(
          extractCmsErrorMessage(err, "Gagal menghapus master pekerjaan."),
        );
      },
    });
  };

  const busyUuid = updateMutation.isPending
    ? (updateMutation.variables?.uuid ?? null)
    : null;

  const filterPills: { key: MappingFilter; label: string; count: number }[] = [
    { key: "ALL", label: "Semua", count: counts.total },
    { key: "MAPPED", label: "Terpetakan", count: counts.mapped },
    { key: "UNMAPPED", label: "Belum Dipetakan", count: counts.unmapped },
  ];

  if (pekerjaanQuery.isLoading) {
    return (
      <SkeletonTablePage
        columns={4}
        rows={6}
        label="Memuat daftar master pekerjaan…"
      />
    );
  }

  if (pekerjaanQuery.isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl bg-card px-6 py-12 text-center"
      >
        <p className="text-[15px] font-semibold text-foreground">
          Gagal memuat master pekerjaan
        </p>
        <p className="mt-1 max-w-md text-[13.5px] text-muted-foreground">
          {extractCmsErrorMessage(
            pekerjaanQuery.error,
            "Terjadi kesalahan saat menghubungi server.",
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => pekerjaanQuery.refetch()}
          className="mt-4 h-9 rounded-full px-4 text-[13.5px] cursor-pointer"
        >
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar pencarian & filter status pemetaan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pekerjaan atau bidang profesi…"
            aria-label="Cari master pekerjaan"
            className={cn(dashboardInputClass, "pl-9.5 pr-9")}
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian pekerjaan"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Filter status pemetaan pekerjaan"
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterPills.map((pill) => {
            const active = filterMode === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilterMode(pill.key)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <span>{pill.label}</span>
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    active
                      ? "text-primary-foreground/85"
                      : "text-muted-foreground",
                  )}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabel */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-card px-6 py-14 text-center">
          <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Briefcase className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-[15px] font-semibold text-foreground">
            {options.length === 0
              ? "Belum ada data master pekerjaan"
              : "Tidak ada pekerjaan yang cocok"}
          </h3>
          <p className="mt-1 max-w-md text-[13.5px] text-muted-foreground">
            {options.length === 0
              ? "Tambahkan daftar pekerjaan seperti Dokter, Programmer, Dosen, atau Advokat agar dapat dipetakan ke bidang profesi."
              : "Ubah kata kunci pencarian atau pilih filter pemetaan lain."}
          </p>
          {options.length === 0 && canManage ? (
            <Button
              type="button"
              size="sm"
              onClick={() => onCreateOpenChange(true)}
              className={cn(dashboardPrimaryButtonClass, "mt-4")}
            >
              <Plus className="size-4" />
              <span>Tambah Pekerjaan Pertama</span>
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-black/[0.04] hover:bg-transparent dark:border-border/60">
                  <TableHead className="min-w-[240px] pl-5 text-[12.5px] font-medium text-muted-foreground">
                    Nama Pekerjaan
                  </TableHead>
                  <TableHead className="min-w-[220px] text-[12.5px] font-medium text-muted-foreground">
                    Bidang Profesi
                  </TableHead>
                  <TableHead className="w-36 text-right text-[12.5px] font-medium text-muted-foreground">
                    Anggota
                  </TableHead>
                  <TableHead className="w-16 pr-5 text-right text-[12.5px] font-medium text-muted-foreground">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const isBusy = busyUuid === item.uuid;
                  return (
                    <TableRow
                      key={item.uuid}
                      className="border-b border-black/[0.04] transition-colors last:border-b-0 hover:bg-muted/35 dark:border-border/50"
                    >
                      <TableCell className="py-3.5 pl-5 align-middle font-medium text-foreground">
                        {item.nama}
                      </TableCell>
                      <TableCell className="py-3.5 align-middle">
                        {item.bidangProfesi ? (
                          <span className="inline-flex items-center rounded-md bg-muted/70 px-2.5 py-0.5 text-[12.5px] font-medium text-foreground">
                            {item.bidangProfesi.nama}
                          </span>
                        ) : (
                          <span className="text-[13px] text-amber-700 dark:text-amber-300">
                            Belum dipetakan
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="py-3.5 text-right align-middle font-mono text-[13.5px] tabular-nums text-muted-foreground">
                        {item.jumlahAnggota.toLocaleString("id-ID")}
                      </TableCell>
                      <TableCell className="pr-5 text-right align-middle">
                        {canManage ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              disabled={isBusy}
                              aria-label={`Aksi untuk ${item.nama}`}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <MoreVertical className="size-4" />
                              )}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onClick={() => setEditTarget(item)}
                                className="cursor-pointer"
                              >
                                <Edit2 className="mr-2 size-4" />
                                <span>Ubah &amp; Petakan</span>
                              </DropdownMenuItem>
                              {item.bidangProfesiUuid ? (
                                <DropdownMenuItem
                                  onClick={() => handleUnmap(item)}
                                  className="cursor-pointer"
                                >
                                  <Unlink className="mr-2 size-4" />
                                  <span>Lepas dari Bidang</span>
                                </DropdownMenuItem>
                              ) : null}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteTarget(item)}
                                disabled={item.jumlahAnggota > 0}
                                variant="destructive"
                                className="cursor-pointer text-destructive focus:text-destructive disabled:opacity-50"
                              >
                                <Trash2 className="mr-2 size-4" />
                                <span>
                                  {item.jumlahAnggota > 0
                                    ? "Dipakai Anggota"
                                    : "Hapus Pekerjaan"}
                                </span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Dialog Tambah / Ubah Master Pekerjaan */}
      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-semibold text-foreground">
              {isEditing
                ? "Ubah Master Pekerjaan"
                : "Tambah Master Pekerjaan"}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              {isEditing
                ? "Perbarui nama pekerjaan atau ubah pemetaan bidang profesinya."
                : "Tambahkan jenis pekerjaan baru agar dapat dipilih anggota dan dipetakan ke bidang profesi."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate aria-busy={isSaving}>
            <fieldset disabled={isSaving} className="space-y-4 py-2">
              {submitError ? (
                <FormAlert
                  variant="error"
                  title="Gagal menyimpan"
                  message={submitError}
                  onDismiss={() => setSubmitError(null)}
                />
              ) : null}

              <div className="space-y-1.5">
                <Label
                  htmlFor="master-pekerjaan-nama"
                  className="text-[13px] font-medium text-foreground"
                >
                  Nama Pekerjaan <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="master-pekerjaan-nama"
                  value={nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    if (namaError) setNamaError(null);
                  }}
                  onBlur={() => setNamaError(validateNama(nama))}
                  placeholder="Contoh: Software Engineer, Dokter Umum, Advokat"
                  aria-invalid={Boolean(namaError)}
                  aria-describedby={
                    namaError ? "master-pekerjaan-nama-error" : undefined
                  }
                  className={cn(
                    dashboardInputClass,
                    namaError &&
                      "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
                  )}
                />
                {namaError ? (
                  <p
                    id="master-pekerjaan-nama-error"
                    role="alert"
                    className="flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{namaError}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="master-pekerjaan-bidang"
                  className="text-[13px] font-medium text-foreground"
                >
                  Bidang Profesi{" "}
                  <span className="font-normal text-muted-foreground">
                    (opsional)
                  </span>
                </Label>
                <Select
                  value={bidangValue}
                  items={bidangSelectItems}
                  onValueChange={(val) => {
                    if (val) setBidangValue(val);
                  }}
                  disabled={isSaving || bidangListQuery.isLoading}
                >
                  <SelectTrigger
                    id="master-pekerjaan-bidang"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue placeholder="Pilih bidang profesi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UNMAPPED_SENTINEL}>
                      Belum dipetakan ke bidang profesi
                    </SelectItem>
                    {bidangList.map((b) => (
                      <SelectItem key={b.uuid} value={b.uuid}>
                        {b.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </fieldset>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSaving}
                onClick={closeDialog}
                className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className={dashboardPrimaryButtonClass}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Menyimpan…</span>
                  </>
                ) : (
                  <span>
                    {isEditing ? "Simpan Perubahan" : "Tambah Pekerjaan"}
                  </span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
        title="Hapus Master Pekerjaan?"
        description={
          deleteTarget
            ? `"${deleteTarget.nama}" akan dihapus permanen dari daftar master pekerjaan.`
            : ""
        }
        confirmText={deleteMutation.isPending ? "Menghapus…" : "Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
