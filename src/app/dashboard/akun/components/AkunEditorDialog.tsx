"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
import { CabangItem, RoleItem } from "@/features/wilayah/types";
import {
  AkunItem,
  CreateAkunPayload,
  UpdateAkunPayload,
} from "@/features/akun/types";
import { AKUN_WIZARD_STEPS } from "./akun-editor/types";
import { useAkunForm } from "./akun-editor/useAkunForm";
import { StepKredensial } from "./akun-editor/StepKredensial";
import { StepAksesWilayah } from "./akun-editor/StepAksesWilayah";

interface AkunEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  akun: AkunItem | null;
  cabangList: CabangItem[];
  roleList: RoleItem[];
  isLoadingCabang: boolean;
  isLoadingRoles: boolean;
  onCreate: (payload: CreateAkunPayload) => Promise<unknown>;
  onUpdate: (payload: UpdateAkunPayload) => Promise<unknown>;
  isSubmitting: boolean;
}

interface AkunWizardInnerProps {
  akun: AkunItem | null;
  cabangList: CabangItem[];
  roleList: RoleItem[];
  isLoadingCabang: boolean;
  isLoadingRoles: boolean;
  onCreate: (payload: CreateAkunPayload) => Promise<unknown>;
  onUpdate: (payload: UpdateAkunPayload) => Promise<unknown>;
  onCancel: () => void;
  isSubmitting: boolean;
}

function AkunWizardInner({
  akun,
  cabangList,
  roleList,
  isLoadingCabang,
  isLoadingRoles,
  onCreate,
  onUpdate,
  onCancel,
  isSubmitting,
}: AkunWizardInnerProps) {
  const form = useAkunForm({
    akun,
    cabangList,
    roleList,
    onCreate,
    onUpdate,
  });

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = AKUN_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === AKUN_WIZARD_STEPS.length - 1;

  return (
    <form
      onSubmit={form.handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Sticky Stepper Bar */}
      <div className="shrink-0 border-b border-border/80 bg-muted/15 px-6 py-3.5">
        <FormStepper
          steps={AKUN_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan formulir akun"
        />
      </div>

      {/* Scrollable Step Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mb-4">
          <h3
            ref={stepHeadingRef}
            tabIndex={-1}
            className="text-sm font-semibold text-foreground outline-none sm:text-base"
          >
            {form.currentStep + 1}. {activeStepMeta.label}
          </h3>
          {activeStepMeta.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {activeStepMeta.description}
            </p>
          )}
        </div>

        {form.currentStep === 0 && (
          <StepKredensial
            akun={akun}
            isEditing={form.isEditing}
            state={form.state}
            errors={form.errors}
            showPassword={form.showPassword}
            copiedPass={form.copiedPass}
            onToggleShowPassword={() => form.setShowPassword((v) => !v)}
            onGeneratePassword={form.handleGeneratePassword}
            onCopyPassword={form.handleCopyPassword}
            onFieldChange={form.updateField}
            onFieldBlur={form.handleFieldBlur}
          />
        )}

        {form.currentStep === 1 && (
          <StepAksesWilayah
            isEditing={form.isEditing}
            state={form.state}
            errors={form.errors}
            isLoadingCabang={isLoadingCabang}
            isLoadingRoles={isLoadingRoles}
            cabangOptions={form.cabangOptions}
            selectedCabangObj={form.selectedCabangObj}
            sortedRoles={form.sortedRoles}
            selectedRoleUuids={form.selectedRoleUuids}
            isMissingUserRoleWarning={form.isMissingUserRoleWarning}
            onCabangChange={(val) => form.updateField("cabangUuid", val)}
            onStatusChange={form.handleStatusChange}
            onToggleRole={form.toggleRole}
          />
        )}
      </div>

      {/* Sticky Footer */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/80 bg-muted/15 px-6 py-3.5">
        <div>
          {form.currentStep === 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              Batal
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={form.handlePrevStep}
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Kembali</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
            Langkah {form.currentStep + 1} / {AKUN_WIZARD_STEPS.length}
          </span>

          {!isLastStep ? (
            <Button
              type="button"
              size="sm"
              onClick={form.handleNextStep}
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              <span>Lanjut</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              {isSubmitting && (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {form.isEditing ? "Simpan Perubahan" : "Buat Akun Admin"}
              </span>
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function AkunEditorDialog({
  open,
  onOpenChange,
  akun,
  cabangList,
  roleList,
  isLoadingCabang,
  isLoadingRoles,
  onCreate,
  onUpdate,
  isSubmitting,
}: AkunEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="shrink-0 border-b border-border/80 px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
            <KeyRound className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">
              {akun
                ? `Edit Akun: ${akun.username}`
                : "Buat Akun Admin Cabang (Non-Anggota)"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
            {akun
              ? "Perbarui kredensial, status aktif, tautan cabang wilayah, atau hak akses role akun ini."
              : "Lengkapi 2 langkah singkat untuk membuat akun admin DPD/DPC baru."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <AkunWizardInner
            key={akun?.uuid || "new-akun"}
            akun={akun}
            cabangList={cabangList}
            roleList={roleList}
            isLoadingCabang={isLoadingCabang}
            isLoadingRoles={isLoadingRoles}
            onCreate={onCreate}
            onUpdate={onUpdate}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
