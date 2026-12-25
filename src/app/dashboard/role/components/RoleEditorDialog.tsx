"use client";

import { FormEvent, useState } from "react";
import { Copy, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import {
  dashboardInputClass,
  dashboardPrimaryButtonClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  formatRoleDisplayName,
  isSystemLockedRole,
  normalizeRoleCodeInput,
} from "@/features/role/role-permissions.config";
import type {
  CreateRolePayload,
  RoleDetailItem,
  UpdateRolePayload,
} from "@/features/role/types";
import { cn } from "@/lib/utils";

interface RoleEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleDetailItem | null;
  initialTemplateRoleUuid?: string;
  existingRoles: RoleDetailItem[];
  onCreate: (payload: CreateRolePayload) => Promise<void>;
  onUpdate: (payload: UpdateRolePayload) => Promise<void>;
  isSubmitting: boolean;
}

interface RoleFormValues {
  nama: string;
  deskripsi: string;
  templateRoleUuid: string;
}

interface RoleFormErrors {
  nama?: string;
  deskripsi?: string;
}

export function RoleEditorDialog({
  open,
  onOpenChange,
  role,
  initialTemplateRoleUuid,
  existingRoles,
  onCreate,
  onUpdate,
  isSubmitting,
}: RoleEditorDialogProps) {
  const isEdit = Boolean(role);
  const isLocked = isSystemLockedRole(role?.namaRole);

  const [values, setValues] = useState<RoleFormValues>(() => ({
    nama: role?.namaRole ?? "",
    deskripsi: role?.deskripsi ?? "",
    templateRoleUuid: initialTemplateRoleUuid ?? "NONE",
  }));
  const [errors, setErrors] = useState<RoleFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const normalizedPreview = normalizeRoleCodeInput(values.nama);

  const validateField = (
    field: keyof RoleFormErrors,
    nextValues: RoleFormValues,
  ): string | undefined => {
    if (field === "nama") {
      if (isLocked) return undefined;
      const code = normalizeRoleCodeInput(nextValues.nama);
      if (!code) return "Nama role wajib diisi.";
      if (code.length < 3) return "Nama role minimal 3 karakter.";
      if (code.length > 50) return "Nama role maksimal 50 karakter.";
      const duplicate = existingRoles.some(
        (r) => r.namaRole.toUpperCase() === code && r.uuid !== role?.uuid,
      );
      if (duplicate) return `Role "${code}" sudah terdaftar.`;
      return undefined;
    }
    if (field === "deskripsi") {
      if (nextValues.deskripsi.trim().length > 250) {
        return "Deskripsi maksimal 250 karakter.";
      }
      return undefined;
    }
    return undefined;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const nextErrors: RoleFormErrors = {
      nama: validateField("nama", values),
      deskripsi: validateField("deskripsi", values),
    };
    setErrors(nextErrors);

    if (nextErrors.nama || nextErrors.deskripsi) {
      return;
    }

    try {
      if (isEdit && role) {
        await onUpdate({
          uuid: role.uuid,
          nama: isLocked ? undefined : normalizedPreview,
          deskripsi: values.deskripsi.trim(),
        });
      } else {
        const templateRole =
          values.templateRoleUuid !== "NONE"
            ? existingRoles.find((r) => r.uuid === values.templateRoleUuid)
            : null;
        const permissionUuids = templateRole
          ? templateRole.permissions.map((p) => p.uuid)
          : [];

        await onCreate({
          nama: normalizedPreview,
          deskripsi: values.deskripsi.trim() || undefined,
          permissionUuids,
        });
      }
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan role.";
      setSubmitError(message);
    }
  };

  const selectedTemplate =
    !isEdit && values.templateRoleUuid !== "NONE"
      ? existingRoles.find((r) => r.uuid === values.templateRoleUuid)
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl border border-black/[0.06] bg-card p-0 shadow-none dark:border-transparent">
        <DialogHeader className="border-b border-border/50 px-6 py-5 text-left">
          <DialogTitle className="text-[17px] font-semibold tracking-tight text-foreground">
            {isEdit ? "Ubah Informasi Role" : "Tambah Role Baru"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            {isEdit
              ? "Perbarui nama atau keterangan role. Perubahan izin dilakukan pada matriks hak akses."
              : "Buat role baru lalu atur hak aksesnya pada matriks permission."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          className="px-6 py-5"
        >
          <fieldset disabled={isSubmitting} className="space-y-4">
            {submitError ? (
              <FormAlert
                variant="error"
                title="Gagal menyimpan role"
                message={submitError}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label
                htmlFor="role-nama-input"
                className="text-[13px] font-medium text-foreground"
              >
                Nama Role <span className="text-destructive">*</span>
              </Label>
              <Input
                id="role-nama-input"
                value={values.nama}
                disabled={isLocked}
                onChange={(e) => {
                  const next = { ...values, nama: e.target.value };
                  setValues(next);
                  if (errors.nama) {
                    setErrors((prev) => ({
                      ...prev,
                      nama: validateField("nama", next),
                    }));
                  }
                }}
                onBlur={() =>
                  setErrors((prev) => ({
                    ...prev,
                    nama: validateField("nama", values),
                  }))
                }
                placeholder="Contoh: Redaksi Berita atau Admin DPD"
                aria-invalid={Boolean(errors.nama)}
                aria-describedby="role-nama-hint"
                className={cn(
                  dashboardInputClass,
                  errors.nama && "border-destructive/60 focus-visible:border-destructive",
                )}
              />
              {errors.nama ? (
                <p
                  id="role-nama-hint"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.nama}
                </p>
              ) : isLocked ? (
                <p
                  id="role-nama-hint"
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Nama role sistem SUPER_ADMIN dikunci.</span>
                </p>
              ) : (
                <p
                  id="role-nama-hint"
                  className="text-xs text-muted-foreground"
                >
                  Kode tersimpan:{" "}
                  <span className="font-mono font-medium text-foreground/85">
                    {normalizedPreview || "NAMA_ROLE"}
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="role-deskripsi-input"
                className="text-[13px] font-medium text-foreground"
              >
                Deskripsi Role
              </Label>
              <Textarea
                id="role-deskripsi-input"
                rows={3}
                value={values.deskripsi}
                onChange={(e) => {
                  const next = { ...values, deskripsi: e.target.value };
                  setValues(next);
                  if (errors.deskripsi) {
                    setErrors((prev) => ({
                      ...prev,
                      deskripsi: validateField("deskripsi", next),
                    }));
                  }
                }}
                onBlur={() =>
                  setErrors((prev) => ({
                    ...prev,
                    deskripsi: validateField("deskripsi", values),
                  }))
                }
                placeholder="Jelaskan tanggung jawab dan ruang lingkup pengguna dengan role ini..."
                aria-invalid={Boolean(errors.deskripsi)}
                className={cn(
                  "min-h-[84px] resize-none rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0",
                  errors.deskripsi && "border-destructive/60",
                )}
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                {errors.deskripsi ? (
                  <span role="alert" className="font-medium text-destructive">
                    {errors.deskripsi}
                  </span>
                ) : (
                  <span>Opsional, membantu admin mengenali fungsi role.</span>
                )}
                <span className="font-mono tabular-nums">
                  {values.deskripsi.trim().length}/250
                </span>
              </div>
            </div>

            {!isEdit ? (
              <div className="space-y-1.5">
                <Label
                  htmlFor="role-template-select"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-foreground"
                >
                  <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Salin Izin Awal dari Role Lain</span>
                </Label>
                <Select
                  value={values.templateRoleUuid}
                  onValueChange={(val) =>
                    setValues((prev) => ({
                      ...prev,
                      templateRoleUuid: val ?? "NONE",
                    }))
                  }
                >
                  <SelectTrigger
                    id="role-template-select"
                    className={cn(dashboardSelectTriggerClass, "w-full")}
                  >
                    <SelectValue placeholder="Mulai dari kosong (tanpa izin)" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="NONE">
                      Mulai dari kosong (0 izin)
                    </SelectItem>
                    {existingRoles
                      .filter((r) => r.statusRole === "ACTIVE")
                      .map((r) => (
                        <SelectItem key={r.uuid} value={r.uuid}>
                          {formatRoleDisplayName(r.namaRole)} ({r.permissions.length} izin)
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {selectedTemplate
                    ? `Role baru akan dimulai dengan ${selectedTemplate.permissions.length} izin dari ${formatRoleDisplayName(selectedTemplate.namaRole)}.`
                    : "Anda tetap dapat menyesuaikan detail izin setelah role dibuat."}
                </p>
              </div>
            ) : null}

            <DialogFooter className="gap-2 pt-3 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-10 rounded-full border-border/70 px-4 text-[13.5px] font-medium cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className={cn(dashboardPrimaryButtonClass, "min-w-[136px]")}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan…</span>
                  </>
                ) : isEdit ? (
                  "Simpan Perubahan"
                ) : (
                  "Buat Role"
                )}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
