"use client";

import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  GaleriFormValues,
  GaleriItem,
  KATEGORI_GALERI_OPTIONS,
  KategoriGaleri,
  PenempatanMedia,
  SingleMediaType,
  StatusPublikasi,
  SumberVideo,
  getSafeImageSrc,
} from "@/features/galeri/types";
import { useGaleri } from "@/features/galeri/hooks/useGaleri";
import {
  GALERI_FIELD_DOM_ID_MAP,
  GALERI_FIELD_STEP_MAP,
  GaleriFieldKey,
  GaleriFormErrors,
  GaleriFormState,
  GaleriStepIndex,
  UploadedVideoInfo,
  extractYouTubeId,
  normalizeInstagramUrl,
} from "./types";

interface UseGaleriFormParams {
  editingItem: GaleriItem | null;
  canSelectCabang: boolean;
  onSave: (values: GaleriFormValues) => void;
}

const STEP_FIELDS: Record<GaleriStepIndex, GaleriFieldKey[]> = {
  0: ["url", "thumbnailUrl"],
  1: ["title", "customKategori", "tanggal"],
  2: [],
};

function focusGaleriField(field: GaleriFieldKey) {
  const domId = GALERI_FIELD_DOM_ID_MAP[field];
  if (!domId) return;
  requestAnimationFrame(() => {
    const el = document.getElementById(domId);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

function validateGaleriField(
  field: GaleriFieldKey,
  state: GaleriFormState,
): string | undefined {
  switch (field) {
    case "url":
      if (!state.url.trim()) {
        return state.type === "VIDEO" && state.sumberVideo === "UPLOAD"
          ? "Silakan unggah berkas video terlebih dahulu."
          : "URL atau berkas media wajib disertakan.";
      }
      if (
        state.type === "VIDEO" &&
        state.sumberVideo === "YOUTUBE" &&
        !extractYouTubeId(state.url)
      ) {
        return "Tautan belum dikenali sebagai URL YouTube yang valid.";
      }
      if (state.type === "INSTAGRAM" && !normalizeInstagramUrl(state.url)) {
        return "Tautan belum dikenali sebagai link Post/Reel Instagram yang valid.";
      }
      return undefined;
    case "thumbnailUrl":
      if (
        ((state.type === "VIDEO" && state.sumberVideo === "UPLOAD") ||
          state.type === "INSTAGRAM") &&
        !state.thumbnailUrl.trim()
      ) {
        return "Gambar cover / thumbnail wajib diisi.";
      }
      return undefined;
    case "title":
      return !state.title.trim() ? "Judul dokumentasi wajib diisi." : undefined;
    case "customKategori":
      return state.isCustomCategory && !state.customKategori.trim()
        ? "Nama kategori kegiatan kustom wajib diisi."
        : undefined;
    case "tanggal":
      return !state.tanggal.trim()
        ? "Tanggal pelaksanaan kegiatan wajib dipilih."
        : undefined;
    default:
      return undefined;
  }
}

export function useGaleriForm({
  editingItem,
  canSelectCabang,
  onSave,
}: UseGaleriFormParams) {
  const isEditing = Boolean(editingItem);
  const { uploadFoto, uploadVideo, previewMedia } = useGaleri();

  const defaultDate = editingItem?.tanggal
    ? editingItem.tanggal.includes("T")
      ? editingItem.tanggal.split("T")[0]
      : editingItem.tanggal
    : new Date().toISOString().split("T")[0];

  const isInitialCustom = Boolean(
    editingItem?.kategoriKegiatan &&
      !KATEGORI_GALERI_OPTIONS.includes(
        editingItem.kategoriKegiatan as KategoriGaleri,
      ),
  );

  const [state, setState] = useState<GaleriFormState>(() => ({
    type: editingItem?.type || "PHOTO",
    sumberVideo:
      editingItem?.sumberVideo ||
      (editingItem?.type === "VIDEO" && !editingItem.youtubeVideoId
        ? "UPLOAD"
        : "YOUTUBE"),
    title: editingItem?.title || "",
    deskripsi: editingItem?.deskripsi || "",
    isCustomCategory: isInitialCustom,
    customKategori: isInitialCustom ? editingItem?.kategoriKegiatan || "" : "",
    kategori: isInitialCustom
      ? "Lainnya"
      : editingItem?.kategoriKegiatan || "Kongres & Pelantikan",
    url: editingItem?.url || "",
    thumbnailUrl: editingItem?.thumbnailUrl || "",
    tanggal: defaultDate,
    lokasi: editingItem?.lokasi || "",
    duration: editingItem?.duration || "",
    featured: Boolean(
      editingItem?.featured &&
        editingItem?.type === "VIDEO" &&
        editingItem?.status !== "ARCHIVED",
    ),
    status: editingItem?.status || "PUBLISHED",
    penempatan: editingItem?.penempatan || ["GALERI"],
    cabangUuid: editingItem?.cabangUuid ?? null,
  }));

  const [currentStep, setCurrentStep] = useState<GaleriStepIndex>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(
    () => (isEditing ? new Set([0, 1, 2]) : new Set()),
  );
  const [errors, setErrors] = useState<GaleriFormErrors>({});

  // Upload & preview states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [uploadedVideoInfo, setUploadedVideoInfo] =
    useState<UploadedVideoInfo | null>(null);

  const parsedDate = useMemo(() => {
    if (!state.tanggal) return undefined;
    const parts = state.tanggal.split("-").map(Number);
    if (
      parts.length === 3 &&
      !Number.isNaN(parts[0]) &&
      !Number.isNaN(parts[1]) &&
      !Number.isNaN(parts[2])
    ) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return undefined;
  }, [state.tanggal]);

  const youtubeId =
    state.type === "VIDEO" && state.sumberVideo === "YOUTUBE"
      ? extractYouTubeId(state.url)
      : null;

  const instagramInfo = useMemo(() => {
    if (state.type !== "INSTAGRAM" || !state.url) return null;
    return normalizeInstagramUrl(state.url);
  }, [state.type, state.url]);

  const effectiveThumbnail =
    state.thumbnailUrl ||
    (state.type === "VIDEO" && youtubeId
      ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
      : "");

  const errorSteps = useMemo(() => {
    const set = new Set<number>();
    (Object.keys(errors) as GaleriFieldKey[]).forEach((k) => {
      if (errors[k]) set.add(GALERI_FIELD_STEP_MAP[k]);
    });
    return set;
  }, [errors]);

  const clearFieldError = useCallback((field: GaleriFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const updateField = useCallback(
    <K extends keyof GaleriFormState>(key: K, value: GaleriFormState[K]) => {
      setState((prev) => ({ ...prev, [key]: value }));
      if (key in GALERI_FIELD_STEP_MAP) {
        clearFieldError(key as GaleriFieldKey);
      }
    },
    [clearFieldError],
  );

  // Auto-verify URL (debounced 400ms)
  const lastVerifiedUrlRef = useRef<string>("");

  useEffect(() => {
    const trimmed = state.url.trim();
    if (!trimmed) {
      lastVerifiedUrlRef.current = "";
      return;
    }
    if (trimmed === lastVerifiedUrlRef.current) return;

    if (state.type === "VIDEO" && state.sumberVideo === "YOUTUBE") {
      const yId = extractYouTubeId(trimmed);
      if (!yId) return;

      const timer = setTimeout(async () => {
        try {
          setIsPreviewing(true);
          lastVerifiedUrlRef.current = trimmed;
          const preview = await previewMedia(trimmed, "VIDEO");
          if (preview) {
            setState((prev) => ({
              ...prev,
              title: !prev.title && preview.title ? preview.title : prev.title,
              thumbnailUrl:
                !prev.thumbnailUrl && preview.thumbnailUrl
                  ? preview.thumbnailUrl
                  : prev.thumbnailUrl,
              duration:
                !prev.duration && preview.duration
                  ? preview.duration
                  : prev.duration,
            }));
          }
        } catch {
          // Graceful fallback
        } finally {
          setIsPreviewing(false);
        }
      }, 400);

      return () => clearTimeout(timer);
    }

    if (state.type === "INSTAGRAM") {
      const ig = normalizeInstagramUrl(trimmed);
      if (!ig) return;

      if (trimmed !== ig.cleanUrl) {
        setState((prev) => ({ ...prev, url: ig.cleanUrl }));
        return;
      }

      const timer = setTimeout(async () => {
        try {
          setIsPreviewing(true);
          lastVerifiedUrlRef.current = ig.cleanUrl;
          await previewMedia(ig.cleanUrl, "INSTAGRAM");
        } catch {
          // Graceful fallback
        } finally {
          setIsPreviewing(false);
        }
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [state.url, state.type, state.sumberVideo, previewMedia]);

  const handleTypeChange = useCallback(
    (nextType: SingleMediaType) => {
      setState((prev) => {
        if (prev.type === nextType) return prev;
        return {
          ...prev,
          type: nextType,
          featured: nextType === "VIDEO" ? prev.featured : false,
          url: "",
          thumbnailUrl: "",
        };
      });
      setUploadedVideoInfo(null);
      clearFieldError("url");
      clearFieldError("thumbnailUrl");
    },
    [clearFieldError],
  );

  const handleSumberVideoChange = useCallback(
    (nextSource: SumberVideo) => {
      setState((prev) => ({ ...prev, sumberVideo: nextSource, url: "" }));
      setUploadedVideoInfo(null);
      clearFieldError("url");
      clearFieldError("thumbnailUrl");
    },
    [clearFieldError],
  );

  const handleInstagramPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const text = e.clipboardData.getData("text");
      const ig = normalizeInstagramUrl(text);
      if (ig) {
        e.preventDefault();
        updateField("url", ig.cleanUrl);
      }
    },
    [updateField],
  );

  const handlePhotoFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        setIsUploading(true);
        setUploadMessage("Mengunggah foto...");
        const uploadedUrl = await uploadFoto(file);
        setState((prev) => ({
          ...prev,
          url: uploadedUrl,
          thumbnailUrl: prev.thumbnailUrl || uploadedUrl,
        }));
        clearFieldError("url");
        toast.success("Foto berhasil diunggah!");
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Gagal mengunggah foto",
        );
      } finally {
        setIsUploading(false);
        setUploadMessage(null);
        if (e.target) e.target.value = "";
      }
    },
    [uploadFoto, clearFieldError],
  );

  const handleVideoFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 50 * 1024 * 1024) {
        toast.error(
          "Ukuran file video melebihi batas 50MB. Harap kompres video atau gunakan tautan YouTube.",
        );
        if (e.target) e.target.value = "";
        return;
      }
      try {
        setIsUploading(true);
        setUploadMessage(
          `Mengunggah video (${(file.size / (1024 * 1024)).toFixed(1)} MB)...`,
        );
        const res = await uploadVideo(file);
        updateField("url", res.url);
        setUploadedVideoInfo({
          originalName: res.originalName || file.name,
          size: res.size || file.size,
        });
        toast.success("Video lokal berhasil diunggah!");
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Gagal mengunggah video",
        );
      } finally {
        setIsUploading(false);
        setUploadMessage(null);
        if (e.target) e.target.value = "";
      }
    },
    [uploadVideo, updateField],
  );

  const handleThumbFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        setIsUploading(true);
        setUploadMessage("Mengunggah cover...");
        const uploadedUrl = await uploadFoto(file);
        updateField("thumbnailUrl", uploadedUrl);
        toast.success("Gambar cover berhasil diunggah!");
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Gagal mengunggah cover",
        );
      } finally {
        setIsUploading(false);
        setUploadMessage(null);
        if (e.target) e.target.value = "";
      }
    },
    [uploadFoto, updateField],
  );

  const togglePenempatan = useCallback((target: PenempatanMedia) => {
    setState((prev) => {
      if (prev.penempatan.includes(target)) {
        if (prev.penempatan.length === 1) {
          toast.warning("Media harus tampil minimal di satu lokasi.");
          return prev;
        }
        return {
          ...prev,
          penempatan: prev.penempatan.filter((p) => p !== target),
        };
      }
      return { ...prev, penempatan: [...prev.penempatan, target] };
    });
  }, []);

  const handleStatusChange = useCallback((nextStatus: StatusPublikasi) => {
    setState((prev) => ({
      ...prev,
      status: nextStatus,
      featured: nextStatus === "ARCHIVED" ? false : prev.featured,
    }));
  }, []);

  const validateStep = useCallback(
    (step: GaleriStepIndex): boolean => {
      const fields = STEP_FIELDS[step];
      const stepErrors: GaleriFormErrors = {};
      let firstInvalid: GaleriFieldKey | null = null;

      for (const field of fields) {
        const err = validateGaleriField(field, state);
        if (err) {
          stepErrors[field] = err;
          if (!firstInvalid) firstInvalid = field;
        }
      }

      setErrors((prev) => {
        const next = { ...prev };
        for (const field of fields) {
          if (stepErrors[field]) next[field] = stepErrors[field];
          else delete next[field];
        }
        return next;
      });

      if (firstInvalid) {
        focusGaleriField(firstInvalid);
        return false;
      }

      setCompletedSteps((prev) => new Set(prev).add(step));
      return true;
    },
    [state],
  );

  const handleNextStep = useCallback(() => {
    if (!validateStep(currentStep)) return;
    if (currentStep < 2) {
      setCurrentStep((prev) => (prev + 1) as GaleriStepIndex);
    }
  }, [currentStep, validateStep]);

  const handlePrevStep = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => (prev - 1) as GaleriStepIndex);
    }
  }, [currentStep]);

  const canJumpToStep = useCallback(
    (target: number) => {
      if (target === currentStep) return false;
      if (isEditing) return true;
      return target < currentStep || completedSteps.has(target);
    },
    [currentStep, isEditing, completedSteps],
  );

  const handleStepClick = useCallback(
    (target: number) => {
      if (!canJumpToStep(target)) return;
      setCurrentStep(target as GaleriStepIndex);
    },
    [canJumpToStep],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      const allFields: GaleriFieldKey[] = [
        ...STEP_FIELDS[0],
        ...STEP_FIELDS[1],
      ];
      const nextErrors: GaleriFormErrors = {};
      let firstInvalid: GaleriFieldKey | null = null;

      for (const field of allFields) {
        const err = validateGaleriField(field, state);
        if (err) {
          nextErrors[field] = err;
          if (!firstInvalid) firstInvalid = field;
        }
      }

      setErrors(nextErrors);

      if (firstInvalid) {
        setCurrentStep(GALERI_FIELD_STEP_MAP[firstInvalid]);
        focusGaleriField(firstInvalid);
        return;
      }

      let finalThumbnail = getSafeImageSrc(
        effectiveThumbnail,
        "/footage/image1.webp",
      );
      if (
        finalThumbnail === "/footage/image1.webp" &&
        state.type === "PHOTO" &&
        state.url.trim()
      ) {
        finalThumbnail = getSafeImageSrc(
          state.url.trim(),
          "/footage/image1.webp",
        );
      }

      const finalKategori = state.isCustomCategory
        ? state.customKategori.trim()
        : state.kategori.trim();

      const finalFeatured =
        state.type === "VIDEO" && state.status !== "ARCHIVED"
          ? state.featured
          : false;

      const finalUrl =
        state.type === "INSTAGRAM" && instagramInfo
          ? instagramInfo.cleanUrl
          : state.url.trim();

      const payload: GaleriFormValues = {
        title: state.title.trim(),
        deskripsi: state.deskripsi.trim(),
        type: state.type,
        url: finalUrl,
        thumbnailUrl: finalThumbnail,
        kategoriKegiatan: finalKategori,
        tanggal: state.tanggal.trim() || defaultDate,
        lokasi: state.lokasi.trim() || undefined,
        duration:
          state.type === "VIDEO" ? state.duration.trim() || undefined : undefined,
        youtubeVideoId:
          state.type === "VIDEO" &&
          state.sumberVideo === "YOUTUBE" &&
          youtubeId
            ? youtubeId
            : undefined,
        sumberVideo: state.type === "VIDEO" ? state.sumberVideo : null,
        instagramUrl: state.type === "INSTAGRAM" ? finalUrl : undefined,
        penempatan: canSelectCabang ? state.penempatan : ["GALERI"],
        featured: finalFeatured,
        status: state.status,
        ...(canSelectCabang ? { cabangUuid: state.cabangUuid } : {}),
      };

      onSave(payload);
    },
    [
      state,
      effectiveThumbnail,
      instagramInfo,
      defaultDate,
      youtubeId,
      canSelectCabang,
      onSave,
    ],
  );

  return {
    isEditing,
    state,
    errors,
    currentStep,
    completedSteps,
    errorSteps,
    parsedDate,
    youtubeId,
    instagramInfo,
    isUploading,
    uploadMessage,
    isPreviewing,
    uploadedVideoInfo,
    updateField,
    handleTypeChange,
    handleSumberVideoChange,
    handleInstagramPaste,
    handlePhotoFileChange,
    handleVideoFileChange,
    handleThumbFileChange,
    togglePenempatan,
    handleStatusChange,
    handleNextStep,
    handlePrevStep,
    canJumpToStep,
    handleStepClick,
    handleSubmit,
  };
}
