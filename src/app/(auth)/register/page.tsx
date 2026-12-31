"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Step1Identitas } from "@/components/auth/register/Step1Identitas";
import { Step2Kualifikasi } from "@/components/auth/register/Step2Kualifikasi";
import { Step3Wilayah } from "@/components/auth/register/Step3Wilayah";
import { Step4Pembayaran } from "@/components/auth/register/Step4Pembayaran";
import { SuccessScreen } from "@/components/auth/register/SuccessScreen";
import {
  RegistrationStepper,
  StepProps,
} from "@/components/ui/registration-stepper";
import { AuthBreadcrumb } from "@/components/auth/AuthBreadcrumb";

export default function RegisterPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));
  const onSuccess = () => setIsSuccess(true);

  if (isSuccess) {
    return <SuccessScreen />;
  }

  const steps: StepProps[] = [
    {
      step: 1,
      title: "Identitas Diri",
      description: "Lengkapi data diri",
      content: <Step1Identitas onNext={nextStep} />,
    },
    {
      step: 2,
      title: "Kualifikasi",
      description: "Pendidikan, Profesi, dan Pekerjaan",
      content: <Step2Kualifikasi onNext={nextStep} onPrev={prevStep} />,
    },
    {
      step: 3,
      title: "Keanggotaan",
      description: "Pilih lingkup, status pengajuan, dan wilayah PIKI",
      content: <Step3Wilayah onNext={nextStep} onPrev={prevStep} />,
    },
    {
      step: 4,
      title: "Upload KTP",
      description: "Upload Kartu Tanda Penduduk (KTP)",
      content: <Step4Pembayaran onSuccess={onSuccess} onPrev={prevStep} />,
    },
  ];

  return (
    <div className="flex w-full min-h-[calc(100vh-140px)] bg-background">
      {/* Form Area — desktop tetap sama, mobile & tablet padding lebih proporsional */}
      <div className="flex-1 flex flex-col px-3.5 py-5 sm:px-6 sm:py-8 md:px-12 lg:px-32 lg:py-22 overflow-y-auto bg-muted/20">
        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center gap-3 mb-5 sm:mb-7 pb-3.5 sm:pb-4 border-b border-foreground/10">
            <Image
              src="/logo1.png"
              width={36}
              height={36}
              alt="Logo PIKI"
              className="size-9 sm:size-10 shrink-0 object-contain"
            />
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight">
                Pendaftaran Anggota
              </h1>
              <p className="text-primary font-medium text-xs sm:text-sm">PIKI</p>
            </div>
          </div>

          <div className="flex-1">
            <AuthBreadcrumb
              crumbs={[
                { label: "Login", href: "/login" },
                { label: "Register" },
              ]}
              className="mb-4 sm:mb-6"
            />
            <RegistrationStepper
              steps={steps}
              currentStep={currentStep}
              headerTitle="Formulir Pendaftaran"
              headerStatus={`Step ${currentStep}/4`}
            />

            <div className="mt-6 sm:mt-8 text-center">
              <p className="text-sm text-muted-foreground">
                Sudah punya akun?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-primary hover:underline"
                >
                  Masuk sekarang
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
