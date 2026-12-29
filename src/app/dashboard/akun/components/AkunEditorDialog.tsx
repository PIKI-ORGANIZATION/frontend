"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
import {
  DashboardDetailSheet,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
  useSheetSession,
} from "@/components/dashboard/ui/dashboard-sheet";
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

const AKUN_FORM_ID = "akun-wizard-form";

function AkunWizardSheet({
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
  const form = useAkunForm({
    akun,
    cabangList,
    roleList,
    onCreate,
    onUpdate,
  });

  const stepContextRef = useRef<HTMLParagraphElement | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepContextRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = AKUN_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === AKUN_WIZARD_STEPS.length - 1;

  const footerContent = (
    <div className="flex items-center justify-between gap-3">
      <div>
        {form.currentStep === 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={drawerGhostButtonClass}
          >
            Batal
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={form.handlePrevStep}
            disabled={isSubmitting}
            className={drawerGhostButtonClass}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden font-mono text-xs tabular-nums text-foreground/60 sm:inline">
          Langkah {form.currentStep + 1} / {AKUN_WIZARD_STEPS.length}
        </span>

        {!isLastStep ? (
          <Button
            type="button"
            onClick={form.handleNextStep}
            disabled={isSubmitting}
            className={drawerPrimaryButtonClass}
          >
            <span>Lanjut</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            form={AKUN_FORM_ID}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={drawerPrimaryButtonClass}
          >
            {isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{form.isEditing ? "Simpan Perubahan" : "Buat Akun Admin"}</span>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <DashboardDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={akun ? `Edit Akun: ${akun.username}` : "Buat Akun Admin"}
      description={
        akun
          ? "Perbarui kredensial, status aktif, cakupan wilayah, atau hak akses role akun ini."
          : "Atur kredensial masuk, wilayah kerja, dan hak akses admin DPP, DPD, atau DPC."
      }
      headerExtra={
        <FormStepper
          steps={AKUN_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan formulir akun"
        />
      }
      footer={footerContent}
    >
      <form id={AKUN_FORM_ID} onSubmit={form.handleSubmit} noValidate>
        {activeStepMeta.description ? (
          <p
            ref={stepContextRef}
            tabIndex={-1}
            className="mb-5 text-[13px] leading-relaxed text-foreground/70 outline-none"
          >
            {activeStepMeta.description}
          </p>
        ) : null}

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
      </form>
    </DashboardDetailSheet>
  );
}

export function AkunEditorDialog(props: AkunEditorDialogProps) {
  const session = useSheetSession(props.open);

  return (
    <AkunWizardSheet
      key={`${session}-${props.akun?.uuid || "new-akun"}`}
      {...props}
    />
  );
}
