"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  Check,
  Loader2,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import { useCreateMasterPekerjaan } from "@/hooks/api/useBidangProfesi";
import { extractCmsErrorMessage } from "@/lib/cms";
import { cn } from "@/lib/utils";
import type { PekerjaanOption } from "@/types/cms";

type FilterMode = "ALL" | "SELECTED" | "UNMAPPED" | "OTHER_BIDANG";

interface PekerjaanMappingPickerProps {
  options: PekerjaanOption[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  selectedUuids: string[];
  onChange: (nextUuids: string[]) => void;
  /** UUID bidang profesi yang sedang disunting (null saat mode create) */
  currentBidangUuid?: string | null;
  disabled?: boolean;
}

export function PekerjaanMappingPicker({
  options,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  selectedUuids,
  onChange,
  currentBidangUuid = null,
  disabled = false,
}: PekerjaanMappingPickerProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("ALL");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddNama, setQuickAddNama] = useState("");
  const [quickAddError, setQuickAddError] = useState<string | null>(null);

  const createPekerjaanMutation = useCreateMasterPekerjaan();

  const selectedSet = useMemo(() => new Set(selectedUuids), [selectedUuids]);

  const handleQuickAdd = () => {
    const trimmed = quickAddNama.trim();
    if (trimmed.length < 2) {
      setQuickAddError("Nama pekerjaan minimal 2 karakter.");
      return;
    }
    if (trimmed.length > 120) {
      setQuickAddError("Nama pekerjaan maksimal 120 karakter.");
      return;
    }
    setQuickAddError(null);
    createPekerjaanMutation.mutate(
      { nama: trimmed },
      {
        onSuccess: (created) => {
          toast.success(`"${created.nama}" ditambahkan ke master pekerjaan`);
          setQuickAddNama("");
          setShowQuickAdd(false);
          if (created.uuid && !selectedSet.has(created.uuid)) {
            onChange([...selectedUuids, created.uuid]);
          }
        },
        onError: (err) => {
          setQuickAddError(
            extractCmsErrorMessage(err, "Gagal menambahkan pekerjaan baru."),
          );
        },
      },
    );
  };

  const counts = useMemo(() => {
    let unmapped = 0;
    let otherBidang = 0;
    let selectedMembers = 0;
    let reassignedCount = 0;

    for (const opt of options) {
      const belongsToOther = Boolean(
        opt.bidangProfesiUuid && opt.bidangProfesiUuid !== currentBidangUuid,
      );
      if (!opt.bidangProfesiUuid) unmapped += 1;
      if (belongsToOther) otherBidang += 1;
      if (selectedSet.has(opt.uuid)) {
        selectedMembers += opt.jumlahAnggota;
        if (belongsToOther) reassignedCount += 1;
      }
    }

    return {
      total: options.length,
      selected: selectedUuids.length,
      unmapped,
      otherBidang,
      selectedMembers,
      reassignedCount,
    };
  }, [options, selectedSet, selectedUuids.length, currentBidangUuid]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return options.filter((opt) => {
      if (filterMode === "SELECTED" && !selectedSet.has(opt.uuid)) return false;
      if (filterMode === "UNMAPPED" && opt.bidangProfesiUuid !== null) {
        return false;
      }
      if (
        filterMode === "OTHER_BIDANG" &&
        !(opt.bidangProfesiUuid && opt.bidangProfesiUuid !== currentBidangUuid)
      ) {
        return false;
      }
      if (q) {
        const matchName = opt.nama.toLowerCase().includes(q);
        const matchBidang =
          opt.bidangProfesi?.nama.toLowerCase().includes(q) ?? false;
        return matchName || matchBidang;
      }
      return true;
    });
  }, [options, filterMode, selectedSet, currentBidangUuid, search]);

  const toggleItem = (uuid: string) => {
    if (disabled) return;
    if (selectedSet.has(uuid)) {
      onChange(selectedUuids.filter((id) => id !== uuid));
    } else {
      onChange([...selectedUuids, uuid]);
    }
  };

  const handleSelectAllVisible = () => {
    if (disabled || filteredOptions.length === 0) return;
    const merged = new Set(selectedUuids);
    for (const opt of filteredOptions) {
      merged.add(opt.uuid);
    }
    onChange(Array.from(merged));
  };

  const handleClearSelection = () => {
    if (disabled) return;
    onChange([]);
  };

  const filterPills: { key: FilterMode; label: string; count: number }[] = [
    { key: "ALL", label: "Semua", count: counts.total },
    { key: "SELECTED", label: "Dipilih", count: counts.selected },
    { key: "UNMAPPED", label: "Belum Dipetakan", count: counts.unmapped },
    { key: "OTHER_BIDANG", label: "Bidang Lain", count: counts.otherBidang },
  ];

  return (
    <div className="space-y-3.5">
      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            Terpilih:{" "}
            <strong className="font-mono tabular-nums text-foreground">
              {counts.selected}
            </strong>{" "}
            pekerjaan
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" aria-hidden="true" />
            Estimasi anggota:{" "}
            <strong className="font-mono tabular-nums text-foreground">
              {counts.selectedMembers.toLocaleString("id-ID")}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!disabled ? (
            <button
              type="button"
              onClick={() => {
                setShowQuickAdd((prev) => !prev);
                setQuickAddError(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:underline cursor-pointer"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{showQuickAdd ? "Tutup" : "Tambah Pekerjaan"}</span>
            </button>
          ) : null}
          {filteredOptions.length > 0 && !disabled ? (
            <button
              type="button"
              onClick={handleSelectAllVisible}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
            >
              Pilih yang tampil
            </button>
          ) : null}
          {counts.selected > 0 && !disabled ? (
            <button
              type="button"
              onClick={handleClearSelection}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
            >
              Kosongkan ({counts.selected})
            </button>
          ) : null}
        </div>
      </div>

      {/* Inline quick-add Master Pekerjaan */}
      {showQuickAdd && !disabled ? (
        <div className="space-y-2 rounded-xl border border-black/[0.06] bg-muted/25 p-3 dark:border-transparent">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={quickAddNama}
              onChange={(e) => {
                setQuickAddNama(e.target.value);
                if (quickAddError) setQuickAddError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleQuickAdd();
                }
              }}
              disabled={createPekerjaanMutation.isPending}
              placeholder="Ketik nama pekerjaan baru (mis. Software Engineer, Dokter)…"
              aria-label="Nama master pekerjaan baru"
              aria-invalid={Boolean(quickAddError)}
              className={cn(
                dashboardInputClass,
                "h-9 flex-1 bg-background text-[13px]",
                quickAddError &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
              )}
            />
            <Button
              type="button"
              size="sm"
              disabled={createPekerjaanMutation.isPending}
              onClick={handleQuickAdd}
              className="h-9 shrink-0 rounded-full px-4 text-xs cursor-pointer"
            >
              {createPekerjaanMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Menambahkan…</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>Tambahkan &amp; Pilih</span>
                </>
              )}
            </Button>
          </div>
          {quickAddError ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{quickAddError}</span>
            </p>
          ) : (
            <p className="text-[11.5px] text-muted-foreground">
              Pekerjaan baru akan langsung tersimpan di Master Pekerjaan dan
              otomatis tercentang untuk bidang ini.
            </p>
          )}
        </div>
      ) : null}

      {/* Reassignment warning */}
      {counts.reassignedCount > 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200"
        >
          <ArrowRightLeft
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong className="font-semibold">
              {counts.reassignedCount} pekerjaan terpilih
            </strong>{" "}
            saat ini terpetakan ke bidang profesi lain dan akan otomatis{" "}
            <strong className="font-semibold">dipindahkan</strong> ke bidang
            profesi ini saat Anda menyimpan.
          </p>
        </div>
      ) : null}

      {/* Search & filter pills */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={disabled || isLoading}
            placeholder="Cari master pekerjaan atau nama bidang asal…"
            aria-label="Cari master pekerjaan"
            className={cn(dashboardInputClass, "h-9 pl-8.5 pr-8 text-[13px]")}
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian pekerjaan"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Filter daftar pekerjaan"
          className="flex flex-wrap items-center gap-1"
        >
          {filterPills.map((pill) => {
            const active = filterMode === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                disabled={disabled || isLoading}
                onClick={() => setFilterMode(pill.key)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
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

      {/* Checklist body */}
      {isLoading ? (
        <div className="space-y-2 rounded-xl border border-black/[0.06] p-3 dark:border-transparent">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              {errorMessage || "Gagal memuat daftar master pekerjaan."}
            </span>
          </div>
          {onRetry ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRetry}
              className="h-8 rounded-lg text-xs cursor-pointer"
            >
              Coba Lagi
            </Button>
          ) : null}
        </div>
      ) : filteredOptions.length === 0 ? (
        <div className="rounded-xl border border-black/[0.06] bg-muted/20 px-4 py-8 text-center text-xs text-muted-foreground dark:border-transparent">
          {options.length === 0
            ? "Belum ada data master pekerjaan di sistem."
            : "Tidak ada pekerjaan yang cocok dengan filter pencarian."}
        </div>
      ) : (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label="Daftar master pekerjaan"
          className="max-h-80 divide-y divide-black/[0.04] overflow-y-auto rounded-xl border border-black/[0.06] bg-background dark:divide-border/50 dark:border-transparent"
        >
          {filteredOptions.map((opt) => {
            const isSelected = selectedSet.has(opt.uuid);
            const belongsToCurrent = Boolean(
              currentBidangUuid && opt.bidangProfesiUuid === currentBidangUuid,
            );
            const belongsToOther = Boolean(
              opt.bidangProfesiUuid &&
                opt.bidangProfesiUuid !== currentBidangUuid,
            );

            return (
              <button
                key={opt.uuid}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={disabled}
                onClick={() => toggleItem(opt.uuid)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                  isSelected
                    ? "bg-primary/[0.06] hover:bg-primary/[0.09]"
                    : "hover:bg-muted/40",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4.5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-transparent",
                    )}
                  >
                    <Check className="size-3 stroke-[2.5]" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-foreground">
                      {opt.nama}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                      {belongsToOther && opt.bidangProfesi ? (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-1.5 py-0.5 font-medium",
                            isSelected
                              ? "bg-amber-500/15 text-amber-800 dark:text-amber-200"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {isSelected
                            ? `Dipindah dari: ${opt.bidangProfesi.nama}`
                            : `Saat ini: ${opt.bidangProfesi.nama}`}
                        </span>
                      ) : belongsToCurrent ? (
                        <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                          Terpetakan di bidang ini
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Belum dipetakan
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  title="Total anggota dengan pekerjaan ini"
                  className="shrink-0 rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[11.5px] tabular-nums text-muted-foreground"
                >
                  {opt.jumlahAnggota.toLocaleString("id-ID")} anggota
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
