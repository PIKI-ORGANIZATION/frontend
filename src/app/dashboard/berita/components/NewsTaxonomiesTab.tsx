"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  AlertCircle,
  Edit2,
  FolderOpen,
  Hash,
  Loader2,
  MoreVertical,
  Plus,
  RotateCcw,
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
import { Textarea } from "@/components/ui/textarea";
import {
  DashboardSurfaceCard,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import {
  type AdminNewsKategoriItem,
  type AdminNewsTagItem,
  useAdminNewsKategoriList,
  useAdminNewsTagList,
  useCreateNewsKategori,
  useCreateNewsTag,
  useDeleteNewsKategori,
  useDeleteNewsTag,
  useUpdateNewsKategori,
  useUpdateNewsTag,
} from "@/hooks/api/useNews";
import { cn } from "@/lib/utils";

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

function slugifyKategori(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

interface NewsTaxonomiesTabProps {
  canCreateKategori: boolean;
  canUpdateKategori: boolean;
  canDeleteKategori: boolean;
  canCreateTag: boolean;
  canUpdateTag: boolean;
  canDeleteTag: boolean;
}

export function NewsTaxonomiesTab({
  canCreateKategori,
  canUpdateKategori,
  canDeleteKategori,
  canCreateTag,
  canUpdateTag,
  canDeleteTag,
}: NewsTaxonomiesTabProps) {
  // Filters
  const [katSearch, setKatSearch] = useState("");
  const [katStatus, setKatStatus] = useState<StatusFilter>("ALL");
  const [tagSearch, setTagSearch] = useState("");
  const [tagStatus, setTagStatus] = useState<StatusFilter>("ALL");

  // Queries & Mutations
  const kategoriQuery = useAdminNewsKategoriList();
  const tagQuery = useAdminNewsTagList();

  const createKategori = useCreateNewsKategori();
  const updateKategori = useUpdateNewsKategori();
  const deleteKategori = useDeleteNewsKategori();

  const createTag = useCreateNewsTag();
  const updateTag = useUpdateNewsTag();
  const deleteTag = useDeleteNewsTag();

  // Kategori dialog state
  const [katDialogOpen, setKatDialogOpen] = useState(false);
  const [editingKat, setEditingKat] = useState<AdminNewsKategoriItem | null>(
    null,
  );
  const [katNama, setKatNama] = useState("");
  const [katSlug, setKatSlug] = useState("");
  const [katSlugManual, setKatSlugManual] = useState(false);
  const [katDeskripsi, setKatDeskripsi] = useState("");
  const [katFieldErrors, setKatFieldErrors] = useState<{
    nama?: string;
    slug?: string;
    deskripsi?: string;
  }>({});
  const [katSubmitError, setKatSubmitError] = useState<string | null>(null);
  const [deactivateKatTarget, setDeactivateKatTarget] =
    useState<AdminNewsKategoriItem | null>(null);

  // Tag dialog state
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<AdminNewsTagItem | null>(null);
  const [tagNama, setTagNama] = useState("");
  const [tagFieldError, setTagFieldError] = useState<string | null>(null);
  const [tagSubmitError, setTagSubmitError] = useState<string | null>(null);
  const [deactivateTagTarget, setDeactivateTagTarget] =
    useState<AdminNewsTagItem | null>(null);

  const kategoriList = useMemo(
    () => kategoriQuery.data ?? [],
    [kategoriQuery.data],
  );
  const tagList = useMemo(() => tagQuery.data ?? [], [tagQuery.data]);

  const filteredKategori = useMemo(() => {
    const q = katSearch.trim().toLowerCase();
    return kategoriList.filter((item) => {
      if (katStatus !== "ALL" && item.status_kategori !== katStatus) {
        return false;
      }
      if (q) {
        return (
          item.nama_kategori.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q) ||
          (item.deskripsi ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [kategoriList, katSearch, katStatus]);

  const filteredTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    return tagList.filter((item) => {
      if (tagStatus !== "ALL" && item.status_tag !== tagStatus) return false;
      if (q) return item.nama_tag.toLowerCase().includes(q);
      return true;
    });
  }, [tagList, tagSearch, tagStatus]);

  // --- Kategori Dialog Helpers ---
  const openCreateKat = () => {
    setEditingKat(null);
    setKatNama("");
    setKatSlug("");
    setKatSlugManual(false);
    setKatDeskripsi("");
    setKatFieldErrors({});
    setKatSubmitError(null);
    setKatDialogOpen(true);
  };

  const openEditKat = (item: AdminNewsKategoriItem) => {
    setEditingKat(item);
    setKatNama(item.nama_kategori);
    setKatSlug(item.slug);
    setKatSlugManual(true);
    setKatDeskripsi(item.deskripsi ?? "");
    setKatFieldErrors({});
    setKatSubmitError(null);
    setKatDialogOpen(true);
  };

  const validateKatFields = () => {
    const errs: { nama?: string; slug?: string; deskripsi?: string } = {};
    const tNama = katNama.trim();
    const tSlug = katSlug.trim().toLowerCase();
    const tDesc = katDeskripsi.trim();

    if (tNama.length < 3) errs.nama = "Nama kategori minimal 3 karakter.";
    else if (tNama.length > 100)
      errs.nama = "Nama kategori maksimal 100 karakter.";

    if (tSlug.length < 3) errs.slug = "Slug minimal 3 karakter.";
    else if (!/^[a-z0-9-]+$/.test(tSlug)) {
      errs.slug = "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).";
    }

    if (tDesc.length > 300) errs.deskripsi = "Deskripsi maksimal 300 karakter.";
    return errs;
  };

  const handleKatSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setKatSubmitError(null);
    const errs = validateKatFields();
    setKatFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      nama: katNama.trim(),
      slug: katSlug.trim().toLowerCase(),
      deskripsi: katDeskripsi.trim() || undefined,
    };

    if (editingKat) {
      updateKategori.mutate(
        { uuid: editingKat.uuid, values: payload },
        {
          onSuccess: () => {
            toast.success("Kategori berita berhasil diperbarui");
            setKatDialogOpen(false);
          },
          onError: (err) => {
            setKatSubmitError(
              err instanceof Error
                ? err.message
                : "Gagal memperbarui kategori berita.",
            );
          },
        },
      );
      return;
    }

    createKategori.mutate(payload, {
      onSuccess: () => {
        toast.success(`Kategori "${payload.nama}" berhasil ditambahkan`);
        setKatDialogOpen(false);
      },
      onError: (err) => {
        setKatSubmitError(
          err instanceof Error
            ? err.message
            : "Gagal menambahkan kategori berita.",
        );
      },
    });
  };

  const handleReactivateKat = (item: AdminNewsKategoriItem) => {
    updateKategori.mutate(
      { uuid: item.uuid, values: { status_kategori: "ACTIVE" } },
      {
        onSuccess: () =>
          toast.success(`Kategori "${item.nama_kategori}" diaktifkan kembali`),
        onError: (err) =>
          toast.error(
            err instanceof Error
              ? err.message
              : "Gagal mengaktifkan kategori.",
          ),
      },
    );
  };

  const handleConfirmDeactivateKat = () => {
    if (!deactivateKatTarget) return;
    const target = deactivateKatTarget;
    deleteKategori.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`Kategori "${target.nama_kategori}" dinonaktifkan`);
        setDeactivateKatTarget(null);
      },
      onError: (err) =>
        toast.error(
          err instanceof Error ? err.message : "Gagal menonaktifkan kategori.",
        ),
    });
  };

  // --- Tag Dialog Helpers ---
  const openCreateTag = () => {
    setEditingTag(null);
    setTagNama("");
    setTagFieldError(null);
    setTagSubmitError(null);
    setTagDialogOpen(true);
  };

  const openEditTag = (item: AdminNewsTagItem) => {
    setEditingTag(item);
    setTagNama(item.nama_tag);
    setTagFieldError(null);
    setTagSubmitError(null);
    setTagDialogOpen(true);
  };

  const validateTagNama = (val: string): string | null => {
    const t = val.trim();
    if (t.length < 2) return "Nama tag minimal 2 karakter.";
    if (t.length > 50) return "Nama tag maksimal 50 karakter.";
    if (!/^[a-zA-Z0-9\s-]+$/.test(t)) {
      return "Nama tag hanya boleh huruf, angka, spasi, dan tanda hubung (-).";
    }
    return null;
  };

  const handleTagSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTagSubmitError(null);
    const err = validateTagNama(tagNama);
    setTagFieldError(err);
    if (err) return;

    const cleanName = tagNama.trim();
    if (editingTag) {
      updateTag.mutate(
        { uuid: editingTag.uuid, values: { nama_tag: cleanName } },
        {
          onSuccess: () => {
            toast.success("Tag berita berhasil diperbarui");
            setTagDialogOpen(false);
          },
          onError: (mutationErr) => {
            setTagSubmitError(
              mutationErr instanceof Error
                ? mutationErr.message
                : "Gagal memperbarui tag berita.",
            );
          },
        },
      );
      return;
    }

    createTag.mutate(
      { nama_tag: cleanName },
      {
        onSuccess: () => {
          toast.success(`Tag "#${cleanName}" berhasil ditambahkan`);
          setTagDialogOpen(false);
        },
        onError: (mutationErr) => {
          setTagSubmitError(
            mutationErr instanceof Error
              ? mutationErr.message
              : "Gagal menambahkan tag berita.",
          );
        },
      },
    );
  };

  const handleReactivateTag = (item: AdminNewsTagItem) => {
    updateTag.mutate(
      { uuid: item.uuid, values: { status_tag: "ACTIVE" } },
      {
        onSuccess: () =>
          toast.success(`Tag "#${item.nama_tag}" diaktifkan kembali`),
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Gagal mengaktifkan tag.",
          ),
      },
    );
  };

  const handleConfirmDeactivateTag = () => {
    if (!deactivateTagTarget) return;
    const target = deactivateTagTarget;
    deleteTag.mutate(target.uuid, {
      onSuccess: () => {
        toast.success(`Tag "#${target.nama_tag}" dinonaktifkan`);
        setDeactivateTagTarget(null);
      },
      onError: (err) =>
        toast.error(
          err instanceof Error ? err.message : "Gagal menonaktifkan tag.",
        ),
    });
  };

  const isKatSaving = createKategori.isPending || updateKategori.isPending;
  const isTagSaving = createTag.isPending || updateTag.isPending;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* PANEL KIRI: MASTER KATEGORI BERITA */}
      <DashboardSurfaceCard
        title="Master Kategori Berita"
        description="Pengelompokan rubrik utama artikel dan publikasi redaksi."
        action={
          canCreateKategori ? (
            <Button
              type="button"
              size="sm"
              onClick={openCreateKat}
              className={dashboardPrimaryButtonClass}
            >
              <Plus className="size-4" />
              <span>Tambah Kategori</span>
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-3.5">
          {/* Search + Status Pills */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={katSearch}
                onChange={(e) => setKatSearch(e.target.value)}
                placeholder="Cari nama atau slug kategori…"
                aria-label="Cari kategori berita"
                className={cn(dashboardInputClass, "h-9 pl-9 pr-8 text-[13px]")}
              />
              {katSearch ? (
                <button
                  type="button"
                  onClick={() => setKatSearch("")}
                  aria-label="Hapus pencarian kategori"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
            <StatusFilterPills value={katStatus} onChange={setKatStatus} />
          </div>

          {/* List */}
          {kategoriQuery.isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredKategori.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 py-12 text-center dark:bg-muted/25">
              <FolderOpen
                className="mb-2 size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                {kategoriList.length === 0
                  ? "Belum ada kategori berita"
                  : "Tidak ada kategori yang cocok"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {kategoriList.length === 0
                  ? "Tambahkan kategori untuk mengelompokkan artikel berita."
                  : "Ubah kata kunci atau filter status."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.04] rounded-xl border border-black/[0.05] bg-background dark:divide-border/50 dark:border-transparent">
              {filteredKategori.map((item) => {
                const isActive = item.status_kategori === "ACTIVE";
                const newsCount = item._count?.news ?? 0;

                return (
                  <li
                    key={item.uuid}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/35"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          {item.nama_kategori}
                        </p>
                        <StatusDotPill
                          label={isActive ? "Aktif" : "Nonaktif"}
                          tone={isActive ? "positive" : "neutral"}
                        />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        <span className="font-mono">/{item.slug}</span>
                        {" · "}
                        <span className="font-mono tabular-nums">
                          {newsCount} artikel
                        </span>
                        {item.deskripsi ? ` · ${item.deskripsi}` : ""}
                      </p>
                    </div>

                    {canUpdateKategori || canDeleteKategori ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`Aksi untuk kategori ${item.nama_kategori}`}
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          {canUpdateKategori ? (
                            <DropdownMenuItem
                              onClick={() => openEditKat(item)}
                              className="cursor-pointer"
                            >
                              <Edit2 className="mr-2 size-4" />
                              <span>Ubah Kategori</span>
                            </DropdownMenuItem>
                          ) : null}
                          {!isActive && canUpdateKategori ? (
                            <DropdownMenuItem
                              onClick={() => handleReactivateKat(item)}
                              className="cursor-pointer"
                            >
                              <RotateCcw className="mr-2 size-4" />
                              <span>Aktifkan Kembali</span>
                            </DropdownMenuItem>
                          ) : null}
                          {isActive && canDeleteKategori ? (
                            <>
                              {canUpdateKategori ? (
                                <DropdownMenuSeparator />
                              ) : null}
                              <DropdownMenuItem
                                onClick={() => setDeactivateKatTarget(item)}
                                variant="destructive"
                                className="cursor-pointer text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 size-4" />
                                <span>Nonaktifkan</span>
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DashboardSurfaceCard>

      {/* PANEL KANAN: MASTER TAG BERITA */}
      <DashboardSurfaceCard
        title="Master Tag Berita"
        description="Kata kunci lintas topik untuk memudahkan pencarian artikel."
        action={
          canCreateTag ? (
            <Button
              type="button"
              size="sm"
              onClick={openCreateTag}
              className={dashboardPrimaryButtonClass}
            >
              <Plus className="size-4" />
              <span>Tambah Tag</span>
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-3.5">
          {/* Search + Status Pills */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="Cari nama tag…"
                aria-label="Cari tag berita"
                className={cn(dashboardInputClass, "h-9 pl-9 pr-8 text-[13px]")}
              />
              {tagSearch ? (
                <button
                  type="button"
                  onClick={() => setTagSearch("")}
                  aria-label="Hapus pencarian tag"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
            <StatusFilterPills value={tagStatus} onChange={setTagStatus} />
          </div>

          {/* List */}
          {tagQuery.isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredTags.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-dashboard-surface/60 px-4 py-12 text-center dark:bg-muted/25">
              <Hash
                className="mb-2 size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                {tagList.length === 0
                  ? "Belum ada tag berita"
                  : "Tidak ada tag yang cocok"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tagList.length === 0
                  ? "Tambahkan tag agar artikel lebih mudah ditemukan."
                  : "Ubah kata kunci atau filter status."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.04] rounded-xl border border-black/[0.05] bg-background dark:divide-border/50 dark:border-transparent">
              {filteredTags.map((item) => {
                const isActive = item.status_tag === "ACTIVE";
                const newsCount =
                  item._count?.news ?? item.jumlah_penggunaan ?? 0;

                return (
                  <li
                    key={item.uuid}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/35"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          #{item.nama_tag}
                        </p>
                        <StatusDotPill
                          label={isActive ? "Aktif" : "Nonaktif"}
                          tone={isActive ? "positive" : "neutral"}
                        />
                      </div>
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">
                        {newsCount} artikel menggunakan tag ini
                      </p>
                    </div>

                    {canUpdateTag || canDeleteTag ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={`Aksi untuk tag ${item.nama_tag}`}
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          {canUpdateTag ? (
                            <DropdownMenuItem
                              onClick={() => openEditTag(item)}
                              className="cursor-pointer"
                            >
                              <Edit2 className="mr-2 size-4" />
                              <span>Ubah Tag</span>
                            </DropdownMenuItem>
                          ) : null}
                          {!isActive && canUpdateTag ? (
                            <DropdownMenuItem
                              onClick={() => handleReactivateTag(item)}
                              className="cursor-pointer"
                            >
                              <RotateCcw className="mr-2 size-4" />
                              <span>Aktifkan Kembali</span>
                            </DropdownMenuItem>
                          ) : null}
                          {isActive && canDeleteTag ? (
                            <>
                              {canUpdateTag ? <DropdownMenuSeparator /> : null}
                              <DropdownMenuItem
                                onClick={() => setDeactivateTagTarget(item)}
                                variant="destructive"
                                className="cursor-pointer text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 size-4" />
                                <span>Nonaktifkan</span>
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DashboardSurfaceCard>

      {/* Dialog Tambah / Ubah Kategori */}
      <Dialog
        open={katDialogOpen}
        onOpenChange={(open) => {
          if (!open && !isKatSaving) setKatDialogOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-semibold text-foreground">
              {editingKat ? "Ubah Kategori Berita" : "Tambah Kategori Berita"}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Kategori tampil sebagai rubrik pilihan pada formulir berita dan
              filter halaman publik.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleKatSubmit} noValidate aria-busy={isKatSaving}>
            <fieldset disabled={isKatSaving} className="space-y-4 py-2">
              {katSubmitError ? (
                <FormAlert
                  variant="error"
                  title="Gagal menyimpan kategori"
                  message={katSubmitError}
                  onDismiss={() => setKatSubmitError(null)}
                />
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="news-kat-nama" className="text-[13px]">
                  Nama Kategori <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="news-kat-nama"
                  value={katNama}
                  onChange={(e) => {
                    const v = e.target.value;
                    setKatNama(v);
                    if (!katSlugManual) setKatSlug(slugifyKategori(v));
                    if (katFieldErrors.nama) {
                      setKatFieldErrors((p) => ({ ...p, nama: undefined }));
                    }
                  }}
                  placeholder="Contoh: Kajian Kebangsaan, Organisasi"
                  aria-invalid={Boolean(katFieldErrors.nama)}
                  className={cn(
                    dashboardInputClass,
                    katFieldErrors.nama && "border-destructive",
                  )}
                />
                {katFieldErrors.nama ? (
                  <InlineError message={katFieldErrors.nama} />
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="news-kat-slug" className="text-[13px]">
                  Slug URL <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="news-kat-slug"
                  value={katSlug}
                  onChange={(e) => {
                    setKatSlugManual(true);
                    setKatSlug(e.target.value);
                    if (katFieldErrors.slug) {
                      setKatFieldErrors((p) => ({ ...p, slug: undefined }));
                    }
                  }}
                  placeholder="kajian-kebangsaan"
                  aria-invalid={Boolean(katFieldErrors.slug)}
                  className={cn(
                    dashboardInputClass,
                    "font-mono text-[13px]",
                    katFieldErrors.slug && "border-destructive",
                  )}
                />
                {katFieldErrors.slug ? (
                  <InlineError message={katFieldErrors.slug} />
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="news-kat-desc" className="text-[13px]">
                  Deskripsi{" "}
                  <span className="font-normal text-muted-foreground">
                    (opsional)
                  </span>
                </Label>
                <Textarea
                  id="news-kat-desc"
                  rows={2}
                  value={katDeskripsi}
                  onChange={(e) => setKatDeskripsi(e.target.value)}
                  placeholder="Ringkasan topik berita dalam kategori ini…"
                  className={cn(
                    katFieldErrors.deskripsi && "border-destructive",
                  )}
                />
                {katFieldErrors.deskripsi ? (
                  <InlineError message={katFieldErrors.deskripsi} />
                ) : null}
              </div>
            </fieldset>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isKatSaving}
                onClick={() => setKatDialogOpen(false)}
                className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isKatSaving}
                className={dashboardPrimaryButtonClass}
              >
                {isKatSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Menyimpan…</span>
                  </>
                ) : (
                  <span>
                    {editingKat ? "Simpan Perubahan" : "Tambah Kategori"}
                  </span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah / Ubah Tag */}
      <Dialog
        open={tagDialogOpen}
        onOpenChange={(open) => {
          if (!open && !isTagSaving) setTagDialogOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[17px] font-semibold text-foreground">
              {editingTag ? "Ubah Tag Berita" : "Tambah Tag Berita"}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Tag membantu pembaca menemukan artikel dengan topik serupa.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleTagSubmit} noValidate aria-busy={isTagSaving}>
            <fieldset disabled={isTagSaving} className="space-y-4 py-2">
              {tagSubmitError ? (
                <FormAlert
                  variant="error"
                  title="Gagal menyimpan tag"
                  message={tagSubmitError}
                  onDismiss={() => setTagSubmitError(null)}
                />
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="news-tag-nama" className="text-[13px]">
                  Nama Tag <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="news-tag-nama"
                  value={tagNama}
                  onChange={(e) => {
                    setTagNama(e.target.value);
                    if (tagFieldError) setTagFieldError(null);
                  }}
                  onBlur={() => setTagFieldError(validateTagNama(tagNama))}
                  placeholder="Contoh: Rakernas, Pemuda, Pendidikan"
                  aria-invalid={Boolean(tagFieldError)}
                  className={cn(
                    dashboardInputClass,
                    tagFieldError && "border-destructive",
                  )}
                />
                {tagFieldError ? (
                  <InlineError message={tagFieldError} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Gunakan huruf, angka, spasi, atau tanda hubung tanpa simbol
                    #.
                  </p>
                )}
              </div>
            </fieldset>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isTagSaving}
                onClick={() => setTagDialogOpen(false)}
                className="h-9 rounded-full px-4 text-[13px] cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isTagSaving}
                className={dashboardPrimaryButtonClass}
              >
                {isTagSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Menyimpan…</span>
                  </>
                ) : (
                  <span>{editingTag ? "Simpan Perubahan" : "Tambah Tag"}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Nonaktifkan Kategori */}
      <ConfirmDialog
        open={Boolean(deactivateKatTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteKategori.isPending) setDeactivateKatTarget(null);
        }}
        title="Nonaktifkan Kategori Berita?"
        description={
          deactivateKatTarget
            ? `Kategori "${deactivateKatTarget.nama_kategori}" akan disembunyikan dari pilihan formulir berita baru. Berita yang sudah terbit tetap aman dan kategori dapat diaktifkan kembali kapan saja.`
            : ""
        }
        confirmText={deleteKategori.isPending ? "Memproses…" : "Nonaktifkan"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDeactivateKat}
      />

      {/* Konfirmasi Nonaktifkan Tag */}
      <ConfirmDialog
        open={Boolean(deactivateTagTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteTag.isPending) setDeactivateTagTarget(null);
        }}
        title="Nonaktifkan Tag Berita?"
        description={
          deactivateTagTarget
            ? `Tag "#${deactivateTagTarget.nama_tag}" akan disembunyikan dari daftar pilihan tag baru dan dapat diaktifkan kembali kapan saja.`
            : ""
        }
        confirmText={deleteTag.isPending ? "Memproses…" : "Nonaktifkan"}
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmDeactivateTag}
      />
    </div>
  );
}

function StatusFilterPills({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (next: StatusFilter) => void;
}) {
  const options: { key: StatusFilter; label: string }[] = [
    { key: "ALL", label: "Semua" },
    { key: "ACTIVE", label: "Aktif" },
    { key: "INACTIVE", label: "Nonaktif" },
  ];

  return (
    <div
      role="group"
      aria-label="Filter status"
      className="inline-flex shrink-0 items-center gap-1"
    >
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.key)}
            className={cn(
              "inline-flex h-8 items-center rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-dashboard-surface text-muted-foreground hover:text-foreground dark:bg-muted",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-xs text-destructive"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
