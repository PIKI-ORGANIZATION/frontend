"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Power,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { useRoleAccounts } from "@/features/role/hooks/useRoles";
import { formatRoleDisplayName } from "@/features/role/role-permissions.config";
import type { RoleDetailItem } from "@/features/role/types";

interface DeactivateRoleDialogProps {
  role: RoleDetailItem | null;
  allRoles: RoleDetailItem[];
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (payload: { uuid: string; reassignToRoleUuid?: string }) => Promise<void>;
}

export function DeactivateRoleDialog({
  role,
  allRoles,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: DeactivateRoleDialogProps) {
  const open = Boolean(role);
  const hasLinkedAccounts = Boolean(role && role.jumlahAkun > 0);

  const { data: accountsData, isLoading: loadingAccounts } = useRoleAccounts(
    hasLinkedAccounts && role ? role.uuid : null,
    open && hasLinkedAccounts,
  );

  // Kandidat role pengganti: semua role ACTIVE selain role yang sedang dinonaktifkan
  const replacementRoles = useMemo(() => {
    if (!role) return [];
    return allRoles
      .filter((r) => r.uuid !== role.uuid && r.statusRole === "ACTIVE")
      .sort((a, b) => {
        // Prioritaskan USER / Anggota di urutan atas sebagai opsi paling aman
        const aIsUser = a.namaRole.toUpperCase() === "USER" ? 0 : 1;
        const bIsUser = b.namaRole.toUpperCase() === "USER" ? 0 : 1;
        if (aIsUser !== bIsUser) return aIsUser - bIsUser;
        return formatRoleDisplayName(a.namaRole).localeCompare(
          formatRoleDisplayName(b.namaRole),
          "id",
        );
      });
  }, [allRoles, role]);

  const replacementOptions = useMemo(
    () =>
      replacementRoles.map((r) => ({
        value: r.uuid,
        label: formatRoleDisplayName(r.namaRole),
        subLabel: `${r.permissions.length} izin aktif · ${r.jumlahAkun} akun`,
      })),
    [replacementRoles],
  );

  const defaultReplacementUuid = replacementRoles[0]?.uuid ?? "";
  const [selectedReplacement, setSelectedReplacement] = useState<string>("");

  const effectiveReplacement = selectedReplacement || defaultReplacementUuid;
  const linkedAccounts = accountsData?.accounts ?? [];
  const totalLinked = accountsData?.total ?? role?.jumlahAkun ?? 0;

  const canSubmit =
    !isSubmitting &&
    (!hasLinkedAccounts || Boolean(effectiveReplacement));

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isSubmitting) {
      setSelectedReplacement("");
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (!role || !canSubmit) return;
    await onConfirm({
      uuid: role.uuid,
      reassignToRoleUuid: hasLinkedAccounts ? effectiveReplacement : undefined,
    });
    setSelectedReplacement("");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl border border-black/[0.06] p-6 dark:border-white/[0.08]">
        <DialogHeader className="space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Power className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-[16.5px] font-semibold text-foreground">
            {hasLinkedAccounts
              ? `Pindahkan Akun & Nonaktifkan Role`
              : `Nonaktifkan Role "${role ? formatRoleDisplayName(role.namaRole) : ""}"?`}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
            {hasLinkedAccounts ? (
              <>
                Role{" "}
                <span className="font-semibold text-foreground">
                  {role ? formatRoleDisplayName(role.namaRole) : ""}
                </span>{" "}
                saat ini masih digunakan oleh{" "}
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {totalLinked} akun
                </span>
                . Pilih role pengganti agar seluruh akun tersebut dipindahkan
                secara aman sebelum role ini dinonaktifkan.
              </>
            ) : (
              <>
                Role ini tidak memiliki akun tertaut. Setelah dinonaktifkan,
                role tidak lagi muncul sebagai pilihan saat menugaskan akun dan
                tetap dapat diaktifkan kembali kapan saja.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {hasLinkedAccounts && (
          <div className="space-y-4 py-1">
            {/* Daftar Akun Tertaut */}
            <div className="rounded-2xl bg-dashboard-surface/80 p-3.5 dark:bg-muted/35 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  Akun Tertaut ({totalLinked})
                </span>
                <Link
                  href="/dashboard/akun"
                  onClick={() => handleOpenChange(false)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <span>Kelola di Akun Admin</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>

              {loadingAccounts ? (
                <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Memuat daftar akun tertaut...</span>
                </div>
              ) : linkedAccounts.length === 0 ? (
                <p className="py-2 text-xs text-muted-foreground">
                  Tidak ada detail akun yang dapat ditampilkan.
                </p>
              ) : (
                <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {linkedAccounts.map((acc) => (
                    <li
                      key={acc.uuid}
                      className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {acc.namaLengkap || acc.username}
                        </p>
                        <p className="truncate text-[11.5px] text-muted-foreground">
                          {acc.email}
                          {acc.namaCabang ? ` · ${acc.namaCabang}` : ""}
                        </p>
                      </div>
                      <StatusDotPill
                        label={acc.statusAkun === "ACTIVE" ? "Aktif" : "Nonaktif"}
                        tone={acc.statusAkun === "ACTIVE" ? "positive" : "neutral"}
                        className="shrink-0"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Pemilih Role Pengganti */}
            {replacementOptions.length > 0 ? (
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-foreground">
                  Pindahkan {totalLinked} akun ke role pengganti
                </label>
                <SearchableSelect
                  value={effectiveReplacement}
                  onValueChange={setSelectedReplacement}
                  options={replacementOptions}
                  placeholder="Pilih role pengganti..."
                  searchPlaceholder="Cari nama role aktif..."
                />
                <p className="flex items-start gap-1.5 pt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Sesi login akun terdampak akan diperbarui otomatis agar hak
                    akses role baru langsung berlaku.
                  </span>
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Belum ada role aktif lain sebagai tujuan pemindahan. Buat role
                  aktif lain terlebih dahulu atau ubah role akun di menu Akun
                  Admin.
                </span>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="mt-2 gap-2 sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => handleOpenChange(false)}
            className="h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!canSubmit}
            onClick={handleConfirm}
            className="h-10 gap-2 rounded-full px-5 text-[13.5px] font-medium cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Power className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {hasLinkedAccounts
                ? "Pindahkan & Nonaktifkan"
                : "Ya, Nonaktifkan Role"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
