"use client";

import React, { FormEvent, useMemo, useState } from "react";
import {
  AlertCircle,
  Edit2,
  Loader2,
  MoreVertical,
  Plus,
  Search,
  Trash2,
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  DashboardSurfaceCard,
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  useBidangMutations,
  useJabatanMutations,
} from "@/features/pengurus/hooks/usePengurus";
import type { BidangItem, JabatanItem } from "@/features/pengurus/types";
import { extractCmsErrorMessage } from "@/lib/cms";
import { cn } from "@/lib/utils";

interface MasterBidangJabatanTabProps {
  bidangList: BidangItem[];
  jabatanList: JabatanItem[];
  isLoadingBidang: boolean;
  isLoadingJabang: boolean;
  canDelete: boolean;
}

function InlineFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-xs leading-snug text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

/* ============================================================================
 * Focused Center Modal — Master Bidang
 * ========================================================================== */
function BidangEditorModal({
  open,
  onOpenChange,
  editing,
  isPending,
  onSubmitValues,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: BidangItem | null;
  isPending: boolean;
  onSubmitValues: (namaBidang: string) => Promise<void>;
}) {
  const [prevKey, setPrevKey] = useState(
    `${open}-${editing?.uuid ?? "create"}`,
  );
  const [namaBidang, setNamaBidang] = useState(editing?.namaBidang ?? "");
  const [error, setError] = useState<string | undefined>(undefined);
  const [serverError, setServerError] = useState<string | null>(null);

  const currentKey = `${open}-${editing?.uuid ?? "create"}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setNamaBidang(editing?.namaBidang ?? "");
    setError(undefined);
    setServerError(null);
  }

  const validate = (val: string) =>
    val.trim().length < 2
      ? "Nama bidang minimal 2 karakter."
      : undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    const validationError = validate(namaBidang);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(undefined);
    setServerError(null);
    try {
      await onSubmitValues(namaBidang.trim());
      onOpenChange(false);
    } catch (err) {
      setServerError(
        extractCmsErrorMessage(err, "Gagal menyimpan bidang kepengurusan."),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:max-w-md">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {editing ? "Edit Bidang Kepengurusan" : "Tambah Bidang Baru"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Digunakan pada struktur kepengurusan dan pengelompokan program kerja.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isPending}
          className="space-y-4 pt-2"
        >
          {serverError ? (
            <FormAlert
              variant="error"
              message={serverError}
              onDismiss={() => setServerError(null)}
              className="rounded-xl"
            />
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="master-bidang-nama" className="text-[13px] font-medium">
              Nama Bidang <span className="text-destructive">*</span>
            </Label>
            <Input
              id="master-bidang-nama"
              disabled={isPending}
              value={namaBidang}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "master-bidang-nama-error" : undefined}
              onChange={(e) => {
                const next = e.target.value;
                setNamaBidang(next);
                if (error && !validate(next)) setError(undefined);
              }}
              onBlur={() => setError(validate(namaBidang))}
              placeholder="Contoh: Bidang Pendidikan & Kaderisasi"
              className={cn(
                dashboardInputClass,
                error &&
                  "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
              )}
            />
            <InlineFieldError id="master-bidang-nama-error" message={error} />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className={dashboardGhostButtonClass}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className={dashboardPrimaryButtonClass}
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>{editing ? "Simpan Perubahan" : "Tambah Bidang"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * Focused Center Modal — Master Jabatan
 * ========================================================================== */
function JabatanEditorModal({
  open,
  onOpenChange,
  editing,
  isPending,
  onSubmitValues,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: JabatanItem | null;
  isPending: boolean;
  onSubmitValues: (values: {
    namaJabatan: string;
    levelJabatan: number;
  }) => Promise<void>;
}) {
  const [prevKey, setPrevKey] = useState(
    `${open}-${editing?.uuid ?? "create"}`,
  );
  const [namaJabatan, setNamaJabatan] = useState(editing?.namaJabatan ?? "");
  const [levelJabatan, setLevelJabatan] = useState(
    editing !== null ? String(editing.levelJabatan) : "1",
  );
  const [errors, setErrors] = useState<{
    namaJabatan?: string;
    levelJabatan?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const currentKey = `${open}-${editing?.uuid ?? "create"}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setNamaJabatan(editing?.namaJabatan ?? "");
    setLevelJabatan(editing !== null ? String(editing.levelJabatan) : "1");
    setErrors({});
    setServerError(null);
  }

  const validateAll = (nama: string, level: string) => {
    const next: { namaJabatan?: string; levelJabatan?: string } = {};
    if (nama.trim().length < 2) {
      next.namaJabatan = "Nama jabatan minimal 2 karakter.";
    }
    const parsed = Number(level);
    if (!level.trim() || !Number.isInteger(parsed) || parsed < 0) {
      next.levelJabatan = "Level jabatan harus berupa bilangan bulat ≥ 0.";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    const nextErrors = validateAll(namaJabatan, levelJabatan);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setServerError(null);
    try {
      await onSubmitValues({
        namaJabatan: namaJabatan.trim(),
        levelJabatan: Number(levelJabatan),
      });
      onOpenChange(false);
    } catch (err) {
      setServerError(
        extractCmsErrorMessage(err, "Gagal menyimpan master jabatan."),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:max-w-md">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {editing ? "Edit Master Jabatan" : "Tambah Jabatan Baru"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Level lebih kecil menunjukkan hierarki lebih tinggi (contoh: Ketua Umum = 1).
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isPending}
          className="space-y-4 pt-2"
        >
          {serverError ? (
            <FormAlert
              variant="error"
              message={serverError}
              onDismiss={() => setServerError(null)}
              className="rounded-xl"
            />
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="master-jabatan-nama" className="text-[13px] font-medium">
              Nama Jabatan <span className="text-destructive">*</span>
            </Label>
            <Input
              id="master-jabatan-nama"
              disabled={isPending}
              value={namaJabatan}
              aria-invalid={Boolean(errors.namaJabatan)}
              aria-describedby={
                errors.namaJabatan ? "master-jabatan-nama-error" : undefined
              }
              onChange={(e) => {
                const next = e.target.value;
                setNamaJabatan(next);
                if (errors.namaJabatan && !validateAll(next, levelJabatan).namaJabatan) {
                  setErrors((prev) => ({ ...prev, namaJabatan: undefined }));
                }
              }}
              onBlur={() =>
                setErrors((prev) => ({
                  ...prev,
                  namaJabatan: validateAll(namaJabatan, levelJabatan).namaJabatan,
                }))
              }
              placeholder="Contoh: Ketua Bidang"
              className={cn(
                dashboardInputClass,
                errors.namaJabatan &&
                  "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
              )}
            />
            <InlineFieldError
              id="master-jabatan-nama-error"
              message={errors.namaJabatan}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="master-jabatan-level" className="text-[13px] font-medium">
              Level Hierarki <span className="text-destructive">*</span>
            </Label>
            <Input
              id="master-jabatan-level"
              type="text"
              inputMode="numeric"
              disabled={isPending}
              value={levelJabatan}
              aria-invalid={Boolean(errors.levelJabatan)}
              aria-describedby={
                errors.levelJabatan ? "master-jabatan-level-error" : undefined
              }
              onChange={(e) => {
                const next = e.target.value.replace(/[^\d]/g, "");
                setLevelJabatan(next);
                if (errors.levelJabatan && !validateAll(namaJabatan, next).levelJabatan) {
                  setErrors((prev) => ({ ...prev, levelJabatan: undefined }));
                }
              }}
              onBlur={() =>
                setErrors((prev) => ({
                  ...prev,
                  levelJabatan: validateAll(namaJabatan, levelJabatan).levelJabatan,
                }))
              }
              placeholder="1"
              className={cn(
                dashboardInputClass,
                "font-mono tabular-nums",
                errors.levelJabatan &&
                  "border-destructive/65 bg-destructive/[0.04] focus-visible:border-destructive",
              )}
            />
            <InlineFieldError
              id="master-jabatan-level-error"
              message={errors.levelJabatan}
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className={dashboardGhostButtonClass}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className={dashboardPrimaryButtonClass}
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>{editing ? "Simpan Perubahan" : "Tambah Jabatan"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * Tab Panel: Master Bidang & Jabatan (Khusus DPP)
 * ========================================================================== */
export function MasterBidangJabatanTab({
  bidangList,
  jabatanList,
  isLoadingBidang,
  isLoadingJabang,
  canDelete,
}: MasterBidangJabatanTabProps) {
  const { createBidang, updateBidang, deleteBidang } = useBidangMutations();
  const { createJabatan, updateJabatan, deleteJabatan } = useJabatanMutations();

  const [bidangSearch, setBidangSearch] = useState("");
  const [jabatanSearch, setJabatanSearch] = useState("");

  const [bidangModalOpen, setBidangModalOpen] = useState(false);
  const [editingBidang, setEditingBidang] = useState<BidangItem | null>(null);
  const [deletingBidang, setDeletingBidang] = useState<BidangItem | null>(null);

  const [jabatanModalOpen, setJabatanModalOpen] = useState(false);
  const [editingJabatan, setEditingJabatan] = useState<JabatanItem | null>(
    null,
  );
  const [deletingJabatan, setDeletingJabatan] = useState<JabatanItem | null>(
    null,
  );

  const filteredBidang = useMemo(() => {
    const q = bidangSearch.trim().toLowerCase();
    if (!q) return bidangList;
    return bidangList.filter((b) => b.namaBidang.toLowerCase().includes(q));
  }, [bidangList, bidangSearch]);

  const filteredJabatan = useMemo(() => {
    const q = jabatanSearch.trim().toLowerCase();
    if (!q) return jabatanList;
    return jabatanList.filter(
      (j) =>
        j.namaJabatan.toLowerCase().includes(q) ||
        String(j.levelJabatan).includes(q),
    );
  }, [jabatanList, jabatanSearch]);

  return (
    <div
      role="tabpanel"
      aria-label="Master Bidang dan Jabatan"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
    >
      {/* 1. Master Bidang Kepengurusan */}
      <DashboardSurfaceCard
        title="Master Bidang Kepengurusan"
        description="Dipakai pada struktur organisasi dan pengelompokan program kerja."
        action={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingBidang(null);
              setBidangModalOpen(true);
            }}
            className={cn(dashboardPrimaryButtonClass, "h-9 px-4 text-[13px]")}
          >
            <Plus className="size-4" />
            <span>Tambah Bidang</span>
          </Button>
        }
        bodyClassName="space-y-3"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
            aria-hidden="true"
          />
          <Input
            value={bidangSearch}
            onChange={(e) => setBidangSearch(e.target.value)}
            placeholder="Cari nama bidang..."
            className={cn(dashboardInputClass, "pl-10 pr-9")}
          />
          {bidangSearch ? (
            <button
              type="button"
              aria-label="Hapus pencarian bidang"
              onClick={() => setBidangSearch("")}
              className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        {isLoadingBidang ? (
          <div className="space-y-2.5 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredBidang.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted-foreground">
            {bidangSearch
              ? "Tidak ada bidang yang cocok dengan pencarian."
              : "Belum ada master bidang kepengurusan."}
          </p>
        ) : (
          <div className="divide-y divide-border/40 rounded-xl border border-black/[0.04] dark:border-transparent">
            {filteredBidang.map((bidang) => (
              <div
                key={bidang.uuid}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-dashboard-surface/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {bidang.namaBidang}
                  </p>
                  {bidang._count ? (
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {bidang._count.strukturList} pengurus ·{" "}
                      {bidang._count.programList} program
                    </p>
                  ) : null}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Menu aksi bidang: ${bidang.namaBidang}`}
                        className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                      />
                    }
                  >
                    <MoreVertical className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="min-w-40 rounded-xl"
                  >
                    <DropdownMenuItem
                      className="cursor-pointer rounded-lg"
                      onClick={() => {
                        setEditingBidang(bidang);
                        setBidangModalOpen(true);
                      }}
                    >
                      <Edit2 className="size-4 shrink-0" />
                      <span>Edit Bidang</span>
                    </DropdownMenuItem>
                    {canDelete ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer rounded-lg"
                          onClick={() => setDeletingBidang(bidang)}
                        >
                          <Trash2 className="size-4 shrink-0" />
                          <span>Hapus</span>
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        )}
      </DashboardSurfaceCard>

      {/* 2. Master Jabatan */}
      <DashboardSurfaceCard
        title="Master Jabatan"
        description="Daftar posisi dan urutan level hierarki kepengurusan nasional hingga cabang."
        action={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingJabatan(null);
              setJabatanModalOpen(true);
            }}
            className={cn(dashboardPrimaryButtonClass, "h-9 px-4 text-[13px]")}
          >
            <Plus className="size-4" />
            <span>Tambah Jabatan</span>
          </Button>
        }
        bodyClassName="space-y-3"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/75"
            aria-hidden="true"
          />
          <Input
            value={jabatanSearch}
            onChange={(e) => setJabatanSearch(e.target.value)}
            placeholder="Cari nama jabatan atau level..."
            className={cn(dashboardInputClass, "pl-10 pr-9")}
          />
          {jabatanSearch ? (
            <button
              type="button"
              aria-label="Hapus pencarian jabatan"
              onClick={() => setJabatanSearch("")}
              className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        {isLoadingJabang ? (
          <div className="space-y-2.5 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredJabatan.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted-foreground">
            {jabatanSearch
              ? "Tidak ada jabatan yang cocok dengan pencarian."
              : "Belum ada master jabatan."}
          </p>
        ) : (
          <div className="divide-y divide-border/40 rounded-xl border border-black/[0.04] dark:border-transparent">
            {filteredJabatan.map((jabatan) => (
              <div
                key={jabatan.uuid}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-dashboard-surface/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {jabatan.namaJabatan}
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                    Level {jabatan.levelJabatan}
                    {jabatan._count
                      ? ` · ${jabatan._count.strukturList} pengurus`
                      : ""}
                  </p>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Menu aksi jabatan: ${jabatan.namaJabatan}`}
                        className="size-8 shrink-0 cursor-pointer rounded-full text-muted-foreground hover:bg-dashboard-surface hover:text-foreground"
                      />
                    }
                  >
                    <MoreVertical className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="min-w-40 rounded-xl"
                  >
                    <DropdownMenuItem
                      className="cursor-pointer rounded-lg"
                      onClick={() => {
                        setEditingJabatan(jabatan);
                        setJabatanModalOpen(true);
                      }}
                    >
                      <Edit2 className="size-4 shrink-0" />
                      <span>Edit Jabatan</span>
                    </DropdownMenuItem>
                    {canDelete ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          className="cursor-pointer rounded-lg"
                          onClick={() => setDeletingJabatan(jabatan)}
                        >
                          <Trash2 className="size-4 shrink-0" />
                          <span>Hapus</span>
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        )}
      </DashboardSurfaceCard>

      {/* Modals & Confirm Dialogs */}
      <BidangEditorModal
        open={bidangModalOpen}
        onOpenChange={setBidangModalOpen}
        editing={editingBidang}
        isPending={createBidang.isPending || updateBidang.isPending}
        onSubmitValues={async (namaBidang) => {
          if (editingBidang) {
            await updateBidang.mutateAsync({
              uuid: editingBidang.uuid,
              values: { namaBidang },
            });
            toast.success("Bidang kepengurusan berhasil diperbarui");
          } else {
            await createBidang.mutateAsync({ namaBidang });
            toast.success("Bidang kepengurusan berhasil ditambahkan");
          }
        }}
      />

      <JabatanEditorModal
        open={jabatanModalOpen}
        onOpenChange={setJabatanModalOpen}
        editing={editingJabatan}
        isPending={createJabatan.isPending || updateJabatan.isPending}
        onSubmitValues={async (values) => {
          if (editingJabatan) {
            await updateJabatan.mutateAsync({
              uuid: editingJabatan.uuid,
              values,
            });
            toast.success("Master jabatan berhasil diperbarui");
          } else {
            await createJabatan.mutateAsync(values);
            toast.success("Master jabatan berhasil ditambahkan");
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingBidang)}
        onOpenChange={(open) => !open && setDeletingBidang(null)}
        title="Hapus bidang kepengurusan?"
        description={`Bidang "${deletingBidang?.namaBidang ?? ""}" akan dihapus. Relasi bidang pada pengurus dan program kerja yang terkait akan dilepas menjadi Umum.`}
        confirmText={deleteBidang.isPending ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={() => {
          if (!deletingBidang) return;
          const target = deletingBidang;
          deleteBidang.mutate(target.uuid, {
            onSuccess: () => {
              toast.success(`Bidang "${target.namaBidang}" berhasil dihapus`);
              setDeletingBidang(null);
            },
            onError: (err) =>
              toast.error(
                extractCmsErrorMessage(err, "Gagal menghapus bidang"),
              ),
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingJabatan)}
        onOpenChange={(open) => !open && setDeletingJabatan(null)}
        title="Hapus master jabatan?"
        description={`Apakah Anda yakin ingin menghapus jabatan "${deletingJabatan?.namaJabatan ?? ""}"? Jabatan yang masih dipakai pengurus tidak dapat dihapus.`}
        confirmText={deleteJabatan.isPending ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={() => {
          if (!deletingJabatan) return;
          const target = deletingJabatan;
          deleteJabatan.mutate(target.uuid, {
            onSuccess: () => {
              toast.success(`Jabatan "${target.namaJabatan}" berhasil dihapus`);
              setDeletingJabatan(null);
            },
            onError: (err) =>
              toast.error(
                extractCmsErrorMessage(err, "Gagal menghapus jabatan"),
              ),
          });
        }}
      />
    </div>
  );
}
