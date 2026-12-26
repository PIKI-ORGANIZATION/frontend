"use client";

import { useState, useMemo, useCallback } from "react";
import {
  CabangItem,
  CabangFormValues,
  DpdItem,
  DpcItem,
  MasterProvinsi,
} from "@/features/wilayah/types";
import { useMasterKabupaten } from "@/features/wilayah/hooks/useWilayah";
import {
  CabangFieldKey,
  CabangFormErrors,
  CabangFormState,
  CabangStepIndex,
  FIELD_DOM_ID_MAP,
  FIELD_STEP_MAP,
  LinkType,
  StatusCabang,
} from "./types";

interface UseCabangFormParams {
  cabang: CabangItem | null;
  cabangList: CabangItem[];
  dpdList: DpdItem[];
  dpcList: DpcItem[];
  masterProvinsi: MasterProvinsi[];
  isSuperAdmin: boolean;
  onSave: (payload: CabangFormValues) => Promise<unknown>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizePhone(value: string): string {
  return value.replace(/[\s\-()]/g, "").trim();
}

function validateSingleField(
  field: CabangFieldKey,
  state: CabangFormState,
  isSuperAdmin: boolean,
): string | undefined {
  switch (field) {
    case "targetId":
      if (isSuperAdmin && state.linkType !== "NONE" && !state.targetId) {
        return state.linkType === "DPD"
          ? "Pilih DPD yang ingin ditautkan atau ubah ke Tanpa Tautan."
          : "Pilih DPC yang ingin ditautkan atau ubah ke Tanpa Tautan.";
      }
      return undefined;
    case "namaCabang":
      return state.namaCabang.trim().length < 3
        ? "Nama profil cabang minimal 3 karakter."
        : undefined;
    case "provinsi":
      return state.provinsi.trim().length < 3
        ? "Provinsi wajib dipilih."
        : undefined;
    case "kabupatenKota":
      return state.kabupatenKota.trim().length < 3
        ? "Kabupaten / Kota wajib diisi (minimal 3 karakter)."
        : undefined;
    case "email":
      return !EMAIL_REGEX.test(state.email.trim())
        ? "Masukkan alamat email yang valid, contoh: dpd.jambi@piki.or.id."
        : undefined;
    case "noWa": {
      const clean = sanitizePhone(state.noWa);
      return !clean || !/^[0-9+]+$/.test(clean)
        ? "Nomor WhatsApp wajib diisi dan hanya boleh angka atau awalan '+'."
        : undefined;
    }
    case "deskripsiCabang":
      return state.deskripsiCabang.trim().length < 5
        ? "Deskripsi cabang minimal 5 karakter."
        : undefined;
    case "visi":
      return state.visi.trim().length < 5
        ? "Visi cabang minimal 5 karakter."
        : undefined;
    case "misi": {
      const validMisi = state.misiList.map((m) => m.trim()).filter(Boolean);
      return validMisi.length === 0
        ? "Tambahkan minimal 1 poin misi cabang."
        : undefined;
    }
    default:
      return undefined;
  }
}

const STEP_FIELDS: Record<CabangStepIndex, CabangFieldKey[]> = {
  0: ["targetId", "namaCabang", "provinsi", "kabupatenKota"],
  1: ["email", "noWa"],
  2: ["deskripsiCabang", "visi", "misi"],
};

function focusFieldByKey(field: CabangFieldKey) {
  const domId = FIELD_DOM_ID_MAP[field];
  if (!domId) return;
  requestAnimationFrame(() => {
    const el = document.getElementById(domId);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

export function useCabangForm({
  cabang,
  cabangList,
  dpdList,
  dpcList,
  masterProvinsi,
  isSuperAdmin,
  onSave,
}: UseCabangFormParams) {
  const isEditing = Boolean(cabang);

  const sortedProvinsi = useMemo(
    () =>
      [...masterProvinsi].sort(
        (a, b) => Number(a.kode_provinsi) - Number(b.kode_provinsi),
      ),
    [masterProvinsi],
  );

  const initialKodeProvinsi = useMemo(() => {
    if (!cabang?.provinsi) return "";
    const match = sortedProvinsi.find(
      (p) => p.nama_provinsi.toLowerCase() === cabang.provinsi.toLowerCase(),
    );
    return match?.kode_provinsi || "";
  }, [cabang, sortedProvinsi]);

  const [state, setState] = useState<CabangFormState>(() => ({
    linkType: cabang?.dpdId ? "DPD" : cabang?.dpcId ? "DPC" : "NONE",
    targetId: cabang?.dpdId
      ? cabang.dpdId
      : cabang?.dpcId
        ? String(cabang.dpcId)
        : "",
    namaCabang: cabang?.namaCabang || "",
    selectedKodeProvinsi: initialKodeProvinsi,
    provinsi: cabang?.provinsi || "",
    kabupatenKota: cabang?.kabupatenKota || "",
    alamat: cabang?.alamat || "",
    statusCabang:
      cabang?.statusCabang === "NON_ACTIVE" ? "NON_ACTIVE" : "ACTIVE",
    email: cabang?.email || "",
    noWa: cabang?.noWa || "",
    instagram: cabang?.instagram || "",
    facebook: cabang?.facebook || "",
    youtube: cabang?.youtube || "",
    deskripsiCabang: cabang?.deskripsiCabang || "",
    visi: cabang?.visi || "",
    misiList:
      cabang?.misi && cabang.misi.length > 0
        ? cabang.misi.map((m) => m.teks)
        : [""],
  }));

  const [currentStep, setCurrentStep] = useState<CabangStepIndex>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(
    () => (isEditing ? new Set([0, 1, 2]) : new Set()),
  );
  const [errors, setErrors] = useState<CabangFormErrors>({});

  const { data: kabupatenList = [], isLoading: isLoadingKab } =
    useMasterKabupaten(state.selectedKodeProvinsi || null);

  // Filter DPD/DPC yang belum dipakai cabang lain (mencegah error 409)
  const availableDpdOptions = useMemo(() => {
    const usedDpdIds = new Set(
      cabangList
        .filter((c) => c.dpdId && c.uuid !== cabang?.uuid)
        .map((c) => c.dpdId as string),
    );
    return [...dpdList]
      .filter(
        (d) =>
          !usedDpdIds.has(d.id) &&
          (!d.cabang || d.cabang.uuid === cabang?.uuid),
      )
      .sort((a, b) => Number(a.kodeProvinsi) - Number(b.kodeProvinsi))
      .map((d) => ({
        value: d.id,
        label: `DPD ${d.dpd}`,
        searchKey: `DPD ${d.dpd}`,
      }));
  }, [dpdList, cabangList, cabang?.uuid]);

  const availableDpcOptions = useMemo(() => {
    const usedDpcIds = new Set(
      cabangList
        .filter((c) => c.dpcId && c.uuid !== cabang?.uuid)
        .map((c) => c.dpcId as number),
    );
    return [...dpcList]
      .filter(
        (d) =>
          !usedDpcIds.has(d.id) &&
          (!d.cabang || d.cabang.uuid === cabang?.uuid),
      )
      .sort((a, b) => {
        const provDiff = Number(a.kode_provinsi) - Number(b.kode_provinsi);
        if (provDiff !== 0) return provDiff;
        return Number(a.kode_kabupaten) - Number(b.kode_kabupaten);
      })
      .map((d) => ({
        value: String(d.id),
        label: `DPC ${d.dpc}`,
        subLabel: `Provinsi ${d.dpd}`,
        searchKey: `DPC ${d.dpc} ${d.dpd}`,
      }));
  }, [dpcList, cabangList, cabang?.uuid]);

  const provinsiOptions = useMemo(() => {
    const base = sortedProvinsi.map((p) => ({
      value: p.nama_provinsi,
      label: p.nama_provinsi,
      searchKey: p.nama_provinsi,
    }));
    if (
      state.provinsi &&
      !base.some((o) => o.value.toLowerCase() === state.provinsi.toLowerCase())
    ) {
      return [
        { value: state.provinsi, label: state.provinsi, searchKey: state.provinsi },
        ...base,
      ];
    }
    return base;
  }, [sortedProvinsi, state.provinsi]);

  const kabupatenOptions = useMemo(() => {
    const base = [...kabupatenList]
      .sort((a, b) => Number(a.kode_kabupaten) - Number(b.kode_kabupaten))
      .map((k) => ({
        value: k.nama_kabupaten,
        label: k.nama_kabupaten,
        searchKey: k.nama_kabupaten,
      }));
    if (
      state.kabupatenKota &&
      !base.some(
        (o) => o.value.toLowerCase() === state.kabupatenKota.toLowerCase(),
      )
    ) {
      return [
        {
          value: state.kabupatenKota,
          label: state.kabupatenKota,
          searchKey: state.kabupatenKota,
        },
        ...base,
      ];
    }
    return base;
  }, [kabupatenList, state.kabupatenKota]);

  const errorSteps = useMemo(() => {
    const set = new Set<number>();
    (Object.keys(errors) as CabangFieldKey[]).forEach((key) => {
      if (errors[key]) set.add(FIELD_STEP_MAP[key]);
    });
    return set;
  }, [errors]);

  const clearFieldError = useCallback((field: CabangFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const updateField = useCallback(
    <K extends keyof CabangFormState>(key: K, value: CabangFormState[K]) => {
      setState((prev) => ({ ...prev, [key]: value }));
      if (key in FIELD_STEP_MAP) {
        clearFieldError(key as CabangFieldKey);
      }
    },
    [clearFieldError],
  );

  const handleFieldBlur = useCallback(
    (field: CabangFieldKey) => {
      const err = validateSingleField(field, state, isSuperAdmin);
      setErrors((prev) => {
        if (!err) {
          if (!prev[field]) return prev;
          const next = { ...prev };
          delete next[field];
          return next;
        }
        return { ...prev, [field]: err };
      });
    },
    [state, isSuperAdmin],
  );

  const handleLinkTypeChange = useCallback(
    (nextType: LinkType) => {
      setState((prev) => ({ ...prev, linkType: nextType, targetId: "" }));
      clearFieldError("targetId");
    },
    [clearFieldError],
  );

  const handleSelectTarget = useCallback(
    (val: string) => {
      clearFieldError("targetId");
      setState((prev) => {
        const next: CabangFormState = { ...prev, targetId: val };
        if (prev.linkType === "DPD") {
          const dpd = dpdList.find((d) => d.id === val);
          if (dpd && !isEditing) {
            if (
              !prev.namaCabang.trim() ||
              prev.namaCabang.startsWith("DPD PIKI ") ||
              prev.namaCabang.startsWith("DPC PIKI ")
            ) {
              next.namaCabang = `DPD PIKI ${dpd.dpd}`;
            }
            next.provinsi = dpd.dpd;
            next.selectedKodeProvinsi = dpd.kodeProvinsi || "";
            next.kabupatenKota = "";
          }
        } else if (prev.linkType === "DPC") {
          const dpc = dpcList.find((d) => String(d.id) === val);
          if (dpc && !isEditing) {
            if (
              !prev.namaCabang.trim() ||
              prev.namaCabang.startsWith("DPD PIKI ") ||
              prev.namaCabang.startsWith("DPC PIKI ")
            ) {
              next.namaCabang = `DPC PIKI ${dpc.dpc}`;
            }
            next.provinsi = dpc.dpd;
            next.selectedKodeProvinsi = dpc.kode_provinsi || "";
            next.kabupatenKota = dpc.dpc;
          }
        }
        return next;
      });
      clearFieldError("namaCabang");
      clearFieldError("provinsi");
      clearFieldError("kabupatenKota");
    },
    [clearFieldError, dpdList, dpcList, isEditing],
  );

  const handleProvinsiChange = useCallback(
    (namaProv: string) => {
      const match = sortedProvinsi.find(
        (p) => p.nama_provinsi.toLowerCase() === namaProv.toLowerCase(),
      );
      setState((prev) => ({
        ...prev,
        provinsi: namaProv,
        selectedKodeProvinsi: match?.kode_provinsi || "",
        kabupatenKota: "",
      }));
      clearFieldError("provinsi");
    },
    [sortedProvinsi, clearFieldError],
  );

  const handleStatusChange = useCallback((val: StatusCabang) => {
    setState((prev) => ({ ...prev, statusCabang: val }));
  }, []);

  const handleAddMisi = useCallback(() => {
    setState((prev) => ({ ...prev, misiList: [...prev.misiList, ""] }));
  }, []);

  const handleChangeMisi = useCallback(
    (index: number, value: string) => {
      setState((prev) => ({
        ...prev,
        misiList: prev.misiList.map((item, i) => (i === index ? value : item)),
      }));
      clearFieldError("misi");
    },
    [clearFieldError],
  );

  const handleRemoveMisi = useCallback((index: number) => {
    setState((prev) => ({
      ...prev,
      misiList:
        prev.misiList.length > 1
          ? prev.misiList.filter((_, i) => i !== index)
          : prev.misiList,
    }));
  }, []);

  const validateStep = useCallback(
    (step: CabangStepIndex): boolean => {
      const fields = STEP_FIELDS[step];
      const stepErrors: CabangFormErrors = {};
      let firstInvalid: CabangFieldKey | null = null;

      for (const field of fields) {
        const err = validateSingleField(field, state, isSuperAdmin);
        if (err) {
          stepErrors[field] = err;
          if (!firstInvalid) firstInvalid = field;
        }
      }

      setErrors((prev) => {
        const next = { ...prev };
        for (const field of fields) {
          if (stepErrors[field]) {
            next[field] = stepErrors[field];
          } else {
            delete next[field];
          }
        }
        return next;
      });

      if (firstInvalid) {
        focusFieldByKey(firstInvalid);
        return false;
      }

      setCompletedSteps((prev) => new Set(prev).add(step));
      return true;
    },
    [state, isSuperAdmin],
  );

  const handleNextStep = useCallback(() => {
    if (!validateStep(currentStep)) return;
    if (currentStep < 2) {
      setCurrentStep((prev) => (prev + 1) as CabangStepIndex);
    }
  }, [currentStep, validateStep]);

  const handlePrevStep = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => (prev - 1) as CabangStepIndex);
    }
  }, [currentStep]);

  const canJumpToStep = useCallback(
    (targetIndex: number) => {
      if (targetIndex === currentStep) return false;
      if (isEditing) return true;
      return targetIndex < currentStep || completedSteps.has(targetIndex);
    },
    [currentStep, isEditing, completedSteps],
  );

  const handleStepClick = useCallback(
    (targetIndex: number) => {
      if (!canJumpToStep(targetIndex)) return;
      setCurrentStep(targetIndex as CabangStepIndex);
    },
    [canJumpToStep],
  );

  const preservedIsCabang = cabang?.isCabang ?? true;

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Validasi seluruh langkah saat submit
      const allFields: CabangFieldKey[] = [
        ...STEP_FIELDS[0],
        ...STEP_FIELDS[1],
        ...STEP_FIELDS[2],
      ];
      const nextErrors: CabangFormErrors = {};
      let firstInvalid: CabangFieldKey | null = null;

      for (const field of allFields) {
        const err = validateSingleField(field, state, isSuperAdmin);
        if (err) {
          nextErrors[field] = err;
          if (!firstInvalid) firstInvalid = field;
        }
      }

      setErrors(nextErrors);

      if (firstInvalid) {
        const targetStep = FIELD_STEP_MAP[firstInvalid];
        setCurrentStep(targetStep);
        focusFieldByKey(firstInvalid);
        return;
      }

      const cleanNoWa = sanitizePhone(state.noWa);
      const cleanMisi = state.misiList.map((m) => m.trim()).filter(Boolean);

      const payload: CabangFormValues = {
        namaCabang: state.namaCabang.trim(),
        provinsi: state.provinsi.trim(),
        kabupatenKota: state.kabupatenKota.trim(),
        alamat: state.alamat.trim() || null,
        deskripsiCabang: state.deskripsiCabang.trim(),
        visi: state.visi.trim(),
        misi: cleanMisi,
        email: state.email.trim(),
        noWa: cleanNoWa,
        // Backend baseCabangSchema mewajibkan tipe string (boleh string kosong "")
        instagram: state.instagram.trim(),
        facebook: state.facebook.trim(),
        youtube: state.youtube.trim(),
        // Field struktural hanya boleh dikirim oleh SuperAdmin DPP
        ...(isSuperAdmin && {
          isCabang: isEditing ? preservedIsCabang : true,
          ...(isEditing && { statusCabang: state.statusCabang }),
          dpdId: state.linkType === "DPD" ? state.targetId || null : null,
          dpcId:
            state.linkType === "DPC" && state.targetId
              ? Number(state.targetId)
              : null,
        }),
      };

      await onSave(payload);
    },
    [state, isSuperAdmin, isEditing, preservedIsCabang, onSave],
  );

  return {
    isEditing,
    state,
    errors,
    currentStep,
    completedSteps,
    errorSteps,
    isLoadingKab,
    availableDpdOptions,
    availableDpcOptions,
    provinsiOptions,
    kabupatenOptions,
    updateField,
    handleFieldBlur,
    handleLinkTypeChange,
    handleSelectTarget,
    handleProvinsiChange,
    handleStatusChange,
    handleAddMisi,
    handleChangeMisi,
    handleRemoveMisi,
    handleNextStep,
    handlePrevStep,
    canJumpToStep,
    handleStepClick,
    handleSubmit,
  };
}
