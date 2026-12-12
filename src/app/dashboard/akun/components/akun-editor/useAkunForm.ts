"use client";

import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { CabangItem, RoleItem } from "@/features/wilayah/types";
import {
  AkunItem,
  CreateAkunPayload,
  StatusAkun,
  UpdateAkunPayload,
} from "@/features/akun/types";
import {
  AKUN_FIELD_DOM_ID_MAP,
  AKUN_FIELD_STEP_MAP,
  AkunFieldKey,
  AkunFormErrors,
  AkunFormState,
  AkunStepIndex,
} from "./types";

interface UseAkunFormParams {
  akun: AkunItem | null;
  cabangList: CabangItem[];
  roleList: RoleItem[];
  onCreate: (payload: CreateAkunPayload) => Promise<unknown>;
  onUpdate: (payload: UpdateAkunPayload) => Promise<unknown>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STEP_FIELDS: Record<AkunStepIndex, AkunFieldKey[]> = {
  0: ["email", "username", "password"],
  1: ["cabangUuid", "roles"],
};

function generateStrongPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const nums = "23456789";
  const syms = "@#$%&*!";
  const all = upper + lower + nums + syms;

  const chars = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    nums[Math.floor(Math.random() * nums.length)],
    syms[Math.floor(Math.random() * syms.length)],
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(all[Math.floor(Math.random() * all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

function focusField(field: AkunFieldKey) {
  const id = AKUN_FIELD_DOM_ID_MAP[field];
  if (!id) return;
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

function validateAkunField(
  field: AkunFieldKey,
  state: AkunFormState,
  selectedRolesCount: number,
  isEditing: boolean,
): string | undefined {
  switch (field) {
    case "email":
      return !EMAIL_REGEX.test(state.email.trim())
        ? "Format email tidak valid, contoh: admin.jambi@piki.or.id."
        : undefined;
    case "username":
      if (state.username.trim().length < 3) {
        return "Username minimal 3 karakter.";
      }
      if (/\s/.test(state.username.trim())) {
        return "Username tidak boleh mengandung spasi.";
      }
      return undefined;
    case "password":
      if (!isEditing && state.password.length < 8) {
        return "Password wajib diisi minimal 8 karakter.";
      }
      if (isEditing && state.password.length > 0 && state.password.length < 8) {
        return "Password baru minimal 8 karakter.";
      }
      return undefined;
    case "cabangUuid":
      if (!isEditing && (!state.cabangUuid || state.cabangUuid === "NONE")) {
        return "Cabang wajib dipilih untuk akun admin non-anggota.";
      }
      return undefined;
    case "roles":
      return selectedRolesCount === 0 ? "Pilih minimal satu role akses." : undefined;
    default:
      return undefined;
  }
}

export function useAkunForm({
  akun,
  cabangList,
  roleList,
  onCreate,
  onUpdate,
}: UseAkunFormParams) {
  const isEditing = Boolean(akun);
  const isMemberLinked = Boolean(akun?.anggotaUuid || akun?.anggota);

  const adminCabangRole = roleList.find(
    (r) => r.namaRole.toUpperCase() === "ADMIN_CABANG",
  );
  const userRole = roleList.find((r) => r.namaRole.toUpperCase() === "USER");

  const [state, setState] = useState<AkunFormState>(() => ({
    email: akun?.email || "",
    username: akun?.username || "",
    password: "",
    statusAkun: akun?.statusAkun === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    cabangUuid: akun?.cabangUuid || (isEditing ? "NONE" : ""),
  }));

  const [selectedRoleUuids, setSelectedRoleUuids] = useState<Set<string>>(
    () => {
      const set = new Set<string>();
      if (akun?.roles && akun.roles.length > 0) {
        akun.roles.forEach((r) => {
          if (r?.uuid) set.add(r.uuid);
        });
      } else if (!isEditing && adminCabangRole) {
        set.add(adminCabangRole.uuid);
      }
      return set;
    },
  );

  const [showPassword, setShowPassword] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [currentStep, setCurrentStep] = useState<AkunStepIndex>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(
    () => (isEditing ? new Set([0, 1]) : new Set()),
  );
  const [errors, setErrors] = useState<AkunFormErrors>({});

  const safeCabangList = useMemo(
    () => (Array.isArray(cabangList) ? cabangList : []),
    [cabangList],
  );

  const cabangOptions = useMemo(() => {
    const mapped = safeCabangList.map((c) => {
      const tingkatLabel = c.dpdId
        ? `Tingkat DPD · ${c.provinsi}`
        : c.dpcId
          ? `Tingkat DPC · ${c.kabupatenKota}`
          : `${c.kabupatenKota}, ${c.provinsi} (Belum tertaut DPD/DPC)`;

      return {
        value: c.uuid,
        label: c.namaCabang,
        subLabel: tingkatLabel,
        searchKey: `${c.namaCabang} ${c.provinsi} ${c.kabupatenKota}`,
      };
    });

    if (isEditing) {
      return [
        {
          value: "NONE",
          label: "Tanpa Tautan Cabang (Lepaskan)",
          subLabel: "Hapus penugasan cabang dari akun ini",
        },
        ...mapped,
      ];
    }

    return mapped;
  }, [safeCabangList, isEditing]);

  const selectedCabangObj = useMemo(() => {
    if (!state.cabangUuid || state.cabangUuid === "NONE") return null;
    return safeCabangList.find((c) => c.uuid === state.cabangUuid) || null;
  }, [safeCabangList, state.cabangUuid]);

  const sortedRoles = useMemo(() => {
    const order = ["ADMIN_CABANG", "KETUA_CABANG", "SUPER_ADMIN", "USER"];
    return [...roleList].sort((a, b) => {
      const ia = order.indexOf(a.namaRole.toUpperCase());
      const ib = order.indexOf(b.namaRole.toUpperCase());
      const ra = ia === -1 ? 99 : ia;
      const rb = ib === -1 ? 99 : ib;
      if (ra !== rb) return ra - rb;
      return a.namaRole.localeCompare(b.namaRole);
    });
  }, [roleList]);

  const errorSteps = useMemo(() => {
    const set = new Set<number>();
    (Object.keys(errors) as AkunFieldKey[]).forEach((k) => {
      if (errors[k]) set.add(AKUN_FIELD_STEP_MAP[k]);
    });
    return set;
  }, [errors]);

  const clearFieldError = useCallback((field: AkunFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const updateField = useCallback(
    <K extends keyof AkunFormState>(key: K, value: AkunFormState[K]) => {
      setState((prev) => ({ ...prev, [key]: value }));
      if (key in AKUN_FIELD_STEP_MAP) {
        clearFieldError(key as AkunFieldKey);
      }
    },
    [clearFieldError],
  );

  const handleFieldBlur = useCallback(
    (field: AkunFieldKey) => {
      const err = validateAkunField(
        field,
        state,
        selectedRoleUuids.size,
        isEditing,
      );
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
    [state, selectedRoleUuids.size, isEditing],
  );

  const toggleRole = useCallback(
    (roleUuid: string) => {
      setSelectedRoleUuids((prev) => {
        const next = new Set(prev);
        if (next.has(roleUuid)) next.delete(roleUuid);
        else next.add(roleUuid);
        return next;
      });
      clearFieldError("roles");
    },
    [clearFieldError],
  );

  const handleStatusChange = useCallback((val: StatusAkun) => {
    setState((prev) => ({ ...prev, statusAkun: val }));
  }, []);

  const handleGeneratePassword = useCallback(() => {
    const generated = generateStrongPassword(12);
    setState((prev) => ({ ...prev, password: generated }));
    setShowPassword(true);
    clearFieldError("password");
  }, [clearFieldError]);

  const handleCopyPassword = useCallback(() => {
    if (!state.password) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(state.password).then(() => {
        setCopiedPass(true);
        toast.success("Password berhasil disalin");
        setTimeout(() => setCopiedPass(false), 2000);
      });
    }
  }, [state.password]);

  const validateStep = useCallback(
    (step: AkunStepIndex): boolean => {
      const fields = STEP_FIELDS[step];
      const stepErrors: AkunFormErrors = {};
      let firstInvalid: AkunFieldKey | null = null;

      for (const field of fields) {
        const err = validateAkunField(
          field,
          state,
          selectedRoleUuids.size,
          isEditing,
        );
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
        focusField(firstInvalid);
        return false;
      }

      setCompletedSteps((prev) => new Set(prev).add(step));
      return true;
    },
    [state, selectedRoleUuids.size, isEditing],
  );

  const handleNextStep = useCallback(() => {
    if (!validateStep(currentStep)) return;
    if (currentStep < 1) setCurrentStep(1);
  }, [currentStep, validateStep]);

  const handlePrevStep = useCallback(() => {
    if (currentStep > 0) setCurrentStep(0);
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
      setCurrentStep(target as AkunStepIndex);
    },
    [canJumpToStep],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const allFields: AkunFieldKey[] = [...STEP_FIELDS[0], ...STEP_FIELDS[1]];
      const nextErrors: AkunFormErrors = {};
      let firstInvalid: AkunFieldKey | null = null;

      for (const field of allFields) {
        const err = validateAkunField(
          field,
          state,
          selectedRoleUuids.size,
          isEditing,
        );
        if (err) {
          nextErrors[field] = err;
          if (!firstInvalid) firstInvalid = field;
        }
      }

      setErrors(nextErrors);

      if (firstInvalid) {
        setCurrentStep(AKUN_FIELD_STEP_MAP[firstInvalid]);
        focusField(firstInvalid);
        return;
      }

      const roleUuidsArray = Array.from(selectedRoleUuids);

      if (!isEditing) {
        await onCreate({
          email: state.email.trim(),
          username: state.username.trim(),
          password: state.password,
          cabangUuid: state.cabangUuid,
          roleUuids: roleUuidsArray,
        });
        return;
      }

      if (!akun) return;

      const updatePayload: UpdateAkunPayload = {
        uuid: akun.uuid,
        email: state.email.trim(),
        username: state.username.trim(),
        statusAkun: state.statusAkun,
        cabangUuid:
          state.cabangUuid === "NONE" || !state.cabangUuid
            ? null
            : state.cabangUuid,
        roleUuids: roleUuidsArray,
        ...(state.password.length > 0 && { password: state.password }),
      };

      await onUpdate(updatePayload);
    },
    [state, selectedRoleUuids, isEditing, akun, onCreate, onUpdate],
  );

  const isMissingUserRoleWarning = Boolean(
    isMemberLinked && userRole && !selectedRoleUuids.has(userRole.uuid),
  );

  return {
    isEditing,
    state,
    errors,
    currentStep,
    completedSteps,
    errorSteps,
    showPassword,
    setShowPassword,
    copiedPass,
    cabangOptions,
    selectedCabangObj,
    sortedRoles,
    selectedRoleUuids,
    isMissingUserRoleWarning,
    updateField,
    handleFieldBlur,
    toggleRole,
    handleStatusChange,
    handleGeneratePassword,
    handleCopyPassword,
    handleNextStep,
    handlePrevStep,
    canJumpToStep,
    handleStepClick,
    handleSubmit,
  };
}
