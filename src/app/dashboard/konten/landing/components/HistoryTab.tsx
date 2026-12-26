"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  Archive,
  AlertCircle,
  Building2,
  MoreVertical,
} from "lucide-react";
import { HistoryEvent } from "../types";
import { HistoryEditorDialog } from "./HistoryEditorDialog";
import { HistoryPreviewCard } from "./HistoryPreviewCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SkeletonTimelineList } from "@/components/ui/skeleton-presets";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  StatusDotPill,
  type StatusPillTone,
} from "@/components/dashboard/ui/dashboard-sheet";
import { useSejarah } from "@/features/sejarah/hooks/useSejarah";
import { getSafeImageSrc } from "@/features/galeri/types";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { resolveLandingCmsAccess, canWriteCabangItem } from "@/lib/rbac";
import {
  formatCabangSubLabel,
  useCabangList,
} from "@/features/wilayah/hooks/useWilayah";
import { cn } from "@/lib/utils";

interface HistoryTabProps {
  events?: HistoryEvent[];
  setEvents?: React.Dispatch<React.SetStateAction<HistoryEvent[]>>;
  canManage?: boolean;
  enabled?: boolean;
}

function getHistoryStatusMeta(status: HistoryEvent["status"]): {
  label: string;
  tone: StatusPillTone;
} {
  if (status === "PUBLISHED") return { label: "Tayang", tone: "positive" };
  if (status === "ARCHIVED") return { label: "Arsip", tone: "neutral" };
  return { label: "Draf", tone: "warning" };
}

export function HistoryTab({
  events: propEvents,
  setEvents,
  canManage = true,
  enabled = true,
}: HistoryTabProps) {
  const { user } = useCurrentUser();
  const access = useMemo(() => resolveLandingCmsAccess(user), [user]);
  const [selectedCabang, setSelectedCabang] = useState<string>("ALL");

  const { data: cabangList = [] } = useCabangList({
    mode: "dropdown",
    pageSize: 500,
    enabled: enabled && access.scope !== "DPC",
  });

  const cabangNameMap = useMemo(() => {
    if (access.scope === "DPC") return undefined;
    const map: Record<string, string> = {};
    cabangList.forEach((c) => {
      map[c.uuid] = c.namaCabang;
    });
    return map;
  }, [access.scope, cabangList]);

  const cabangSelectOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua Wilayah" },
      ...cabangList.map((c) => {
        const subLabel = formatCabangSubLabel(c);
        return {
          value: c.uuid,
          label: c.namaCabang,
          subLabel,
          searchKey: `${c.namaCabang} ${c.provinsi || ""} ${c.kabupatenKota || ""} ${subLabel || ""}`,
        };
      }),
    ],
    [cabangList],
  );

  const canManageItem = useMemo(
    () => (item: HistoryEvent) =>
      canManage && canWriteCabangItem(user, item.cabangUuid),
    [canManage, user],
  );

  const {
    events: remoteEvents,
    isLoading,
    addEvent,
    updateEvent,
    toggleStatusEvent,
    archiveEvent,
    deleteEvent,
    uploadFoto,
  } = useSejarah({
    fixed: "all",
    fallbackIfEmpty: false,
    enabled,
    ...(access.canSelectCabang && selectedCabang !== "ALL"
      ? { cabangUuid: selectedCabang }
      : {}),
  });

  const effectiveEvents = propEvents && setEvents ? propEvents : remoteEvents;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PUBLISHED" | "DRAFT" | "ARCHIVED"
  >("ALL");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<HistoryEvent | null>(null);
  const [selectedPreviewId, setSelectedPreviewId] = useState<string>("");
  const [deletingTarget, setDeletingTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const filteredEvents = useMemo(() => {
    return effectiveEvents
      .filter((item) => {
        const matchesStatus =
          statusFilter === "ALL" || item.status === statusFilter;
        const q = search.toLowerCase();
        const matchesSearch =
          !q ||
          item.year.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => a.order - b.order);
  }, [effectiveEvents, search, statusFilter]);

  const activePreviewEvent = useMemo(() => {
    if (selectedPreviewId) {
      const found = effectiveEvents.find((e) => e.id === selectedPreviewId);
      if (found) return found;
    }
    return filteredEvents[0] || effectiveEvents[0] || null;
  }, [effectiveEvents, selectedPreviewId, filteredEvents]);

  const handleOpenAdd = () => {
    if (!canManage || access.isUnlinkedBranchAdmin) return;
    setEditingEvent(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: HistoryEvent) => {
    if (!canManageItem(item)) return;
    setEditingEvent(item);
    setEditorOpen(true);
  };

  const handleToggleStatus = async (item: HistoryEvent) => {
    if (!canManageItem(item)) return;
    const newStatus = item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    if (setEvents) {
      setEvents((prev) =>
        prev.map((e) => (e.id === item.id ? { ...e, status: newStatus } : e)),
      );
    }
    try {
      await toggleStatusEvent(item.id);
    } catch {
      // Toast error dikelola oleh hook
    }
  };

  const handleArchive = async (item: HistoryEvent) => {
    if (!canManageItem(item) || item.status === "ARCHIVED") return;
    if (setEvents) {
      setEvents((prev) =>
        prev.map((e) => (e.id === item.id ? { ...e, status: "ARCHIVED" } : e)),
      );
    }
    try {
      await archiveEvent(item.id);
    } catch {
      // Toast error dikelola oleh hook
    }
  };

  const handleConfirmDelete = async () => {
    if (!canManage || !deletingTarget) return;
    const targetItem = effectiveEvents.find((e) => e.id === deletingTarget.id);
    if (targetItem && !canManageItem(targetItem)) return;
    const { id } = deletingTarget;
    if (setEvents) {
      setEvents((prev) => prev.filter((item) => item.id !== id));
    }
    try {
      await deleteEvent(id);
    } catch {
      // Toast error dikelola oleh hook
    } finally {
      setDeletingTarget(null);
    }
  };

  const handleSaveEvent = async (savedEvent: HistoryEvent) => {
    if (!canManage) return;
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, savedEvent);
      } else {
        await addEvent(savedEvent);
      }
      if (setEvents) {
        setEvents((prev) => {
          const exists = prev.some((item) => item.id === savedEvent.id);
          return exists
            ? prev.map((item) =>
                item.id === savedEvent.id ? savedEvent : item,
              )
            : [...prev, savedEvent];
        });
      }
      setSelectedPreviewId(savedEvent.id);
      setEditorOpen(false);
    } catch {
      // Toast error dikelola oleh hook
    }
  };

  return (
    <div className="space-y-4">
      {access.isUnlinkedBranchAdmin && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-amber-500/10 px-4 py-3.5 text-[13px] text-amber-800 dark:text-amber-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Akun admin wilayah belum ditautkan ke Cabang
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Hubungi Superadmin DPP untuk menautkan akun Anda ke profil Cabang
              agar dapat menambah dan mengelola tonggak sejarah.
            </p>
          </div>
        </div>
      )}

      {/* Content Layout: Unified Card List (8 col) + Sticky Preview (4 col) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Toolbar + Daftar Peristiwa */}
        <section className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent lg:col-span-8">
          {/* Toolbar */}
          <div className="flex flex-col gap-2.5 border-b border-border/50 px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
              <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Cari tahun, peristiwa, kata kunci..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface pl-10 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0"
                />
              </div>

              <div className="w-36 shrink-0">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    if (val)
                      setStatusFilter(
                        val as "ALL" | "PUBLISHED" | "DRAFT" | "ARCHIVED",
                      );
                  }}
                >
                  <SelectTrigger className={cn(dashboardSelectTriggerClass, "w-full font-medium")}>
                    <SlidersHorizontal
                      className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="ALL">Semua</SelectItem>
                    <SelectItem value="PUBLISHED">Tayang</SelectItem>
                    <SelectItem value="DRAFT">Draf</SelectItem>
                    <SelectItem value="ARCHIVED">Arsip</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {access.canSelectCabang && (
                <div className="w-full sm:w-48 shrink-0">
                  <SearchableSelect
                    value={selectedCabang}
                    onValueChange={setSelectedCabang}
                    options={cabangSelectOptions}
                    placeholder="Semua Wilayah"
                    searchPlaceholder="Cari DPP, DPD, atau DPC..."
                    emptyMessage="Wilayah tidak ditemukan."
                    icon={<Building2 className="h-4 w-4 text-muted-foreground" />}
                    triggerClassName={cn(dashboardSelectTriggerClass, "font-medium")}
                  />
                </div>
              )}
            </div>

            {canManage && (
              <Button
                type="button"
                onClick={handleOpenAdd}
                disabled={access.isUnlinkedBranchAdmin}
                className={cn(dashboardPrimaryButtonClass, "shrink-0")}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah Sejarah</span>
              </Button>
            )}
          </div>

          {/* Sub-info Bar */}
          <div className="flex items-center justify-between border-b border-border/40 bg-dashboard-surface/60 px-5 py-2.5 text-xs text-muted-foreground dark:bg-muted/30">
            <span>
              Menampilkan{" "}
              <strong className="font-semibold tabular-nums text-foreground">
                {filteredEvents.length}
              </strong>{" "}
              peristiwa sejarah
            </span>
            <span className="hidden sm:inline">
              Klik baris untuk melihat pratinjau kartu
            </span>
          </div>

          {isLoading && effectiveEvents.length === 0 ? (
            <SkeletonTimelineList rows={4} label="Memuat peristiwa sejarah…" />
          ) : filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-14 text-center text-muted-foreground">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dashboard-surface dark:bg-muted">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                Tidak ada peristiwa yang cocok
              </p>
              <p className="text-xs text-muted-foreground">
                Coba sesuaikan kata kunci pencarian atau saringan status.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/40">
              {filteredEvents.map((item) => {
                const isSelected =
                  item.id === (activePreviewEvent?.id || selectedPreviewId);
                const itemCanManage = canManageItem(item);
                const cabangLabel = item.cabangUuid
                  ? cabangNameMap?.[item.cabangUuid] || "Wilayah Cabang"
                  : "Pusat (DPP)";
                const statusMeta = getHistoryStatusMeta(item.status);

                return (
                  <li
                    key={item.id}
                    onClick={() => setSelectedPreviewId(item.id)}
                    className={cn(
                      "flex cursor-pointer flex-col items-start justify-between gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center",
                      isSelected
                        ? "bg-primary/[0.05] dark:bg-primary/10"
                        : "hover:bg-dashboard-surface/55 dark:hover:bg-muted/30",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      {/* Thumbnail Footage */}
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={getSafeImageSrc(
                            item.image,
                            "/footage/image1.webp",
                          )}
                          alt={item.title}
                          fill
                          sizes="48px"
                          unoptimized={
                            item.image.startsWith("data:") ||
                            item.image.startsWith("blob:")
                          }
                          className="object-cover"
                        />
                      </div>

                      {/* Info Peristiwa */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-dashboard-surface px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground dark:bg-muted">
                            {item.year}
                          </span>
                          <span className="truncate text-[15px] font-semibold text-foreground">
                            {item.title}
                          </span>
                          <StatusDotPill
                            label={statusMeta.label}
                            tone={statusMeta.tone}
                          />
                          {cabangNameMap && (
                            <span className="text-xs text-muted-foreground">
                              {cabangLabel}
                            </span>
                          )}
                        </div>
                        <p className="line-clamp-1 text-[13px] text-muted-foreground">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    {/* Aksi Baris */}
                    {itemCanManage && (
                      <div
                        className="flex shrink-0 items-center self-end sm:self-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Menu aksi peristiwa: ${item.title}`}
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
                            <DropdownMenuItem
                              className="cursor-pointer rounded-lg text-[13px]"
                              onClick={() => handleOpenEdit(item)}
                            >
                              <Edit2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Edit Peristiwa</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="cursor-pointer rounded-lg text-[13px]"
                              onClick={() => handleToggleStatus(item)}
                            >
                              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>
                                {item.status === "PUBLISHED"
                                  ? "Jadikan Draf"
                                  : "Tayangkan"}
                              </span>
                            </DropdownMenuItem>
                            {item.status !== "ARCHIVED" && (
                              <DropdownMenuItem
                                className="cursor-pointer rounded-lg text-[13px]"
                                onClick={() => handleArchive(item)}
                              >
                                <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Arsipkan</span>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              className="cursor-pointer rounded-lg text-[13px]"
                              onClick={() =>
                                setDeletingTarget({
                                  id: item.id,
                                  title: item.title,
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Hapus</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Kolom Kanan: Live Preview Kartu Terpilih */}
        <div className="lg:sticky lg:top-6 lg:col-span-4">
          {activePreviewEvent ? (
            <HistoryPreviewCard event={activePreviewEvent} />
          ) : (
            <div className="rounded-2xl border border-black/[0.04] bg-card p-10 text-center text-[13px] text-muted-foreground dark:border-transparent">
              Pilih tonggak sejarah untuk melihat simulasi kartu publik.
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Drawer Editor Sejarah */}
      {canManage && (
        <HistoryEditorDialog
          open={editorOpen}
          onOpenChange={setEditorOpen}
          event={editingEvent}
          canSelectCabang={access.canSelectCabang}
          cabangOptions={cabangList}
          onSave={handleSaveEvent}
          onUploadPhoto={uploadFoto}
        />
      )}

      {canManage && (
        <ConfirmDialog
          open={Boolean(deletingTarget)}
          onOpenChange={(open) => !open && setDeletingTarget(null)}
          title="Hapus Peristiwa Sejarah?"
          description={`Peristiwa "${deletingTarget?.title || ""}" akan dihapus dari daftar CMS dan linimasa publik PIKI.`}
          confirmText="Ya, Hapus"
          cancelText="Batal"
          variant="destructive"
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
