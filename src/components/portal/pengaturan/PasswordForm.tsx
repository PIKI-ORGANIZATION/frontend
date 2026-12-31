"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, LogOut } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { useChangePassword } from "@/hooks/api/useProfile";
import { logoutAllSessions } from "@/lib/api";
import { cn } from "@/lib/utils";

export const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "Kata sandi saat ini wajib diisi."),
    newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.newPassword !== data.oldPassword, {
    message: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
    path: ["newPassword"],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

const portalPasswordInputClass = cn(
  dashboardInputClass,
  "min-h-11 sm:min-h-10 pr-12 text-base sm:text-[13.5px]",
);

export function PasswordForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const changePassword = useChangePassword();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const handleLogoutAllDevices = async () => {
    try {
      setIsLoggingOutAll(true);
      await queryClient.cancelQueries();
      queryClient.clear();
      await logoutAllSessions();
      toast.success("Semua sesi di seluruh perangkat telah diakhiri.");
      router.push("/login");
    } catch {
      toast.error("Gagal mengakhiri sesi perangkat lain.");
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: PasswordFormValues) => {
    setServerError(null);
    changePassword.mutate(
      {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          toast.success("Kata sandi berhasil diperbarui.");
          passwordForm.reset();
          setShowOld(false);
          setShowNew(false);
          setShowConfirm(false);
        },
        onError: (err) => {
          const message = err.message || "Gagal memperbarui kata sandi.";
          setServerError(message);
          toast.error(message);
        },
      },
    );
  };

  return (
    <Form {...passwordForm}>
      <form
        noValidate
        aria-labelledby="password-form-heading"
        aria-busy={changePassword.isPending}
        onSubmit={passwordForm.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <div>
          <h2
            id="password-form-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            Ubah Kata Sandi
          </h2>
          <p className="mt-0.5 text-[13px] text-foreground/65">
            Minimal 6 karakter. Mengubah kata sandi otomatis mengakhiri sesi
            login di perangkat lain.
          </p>
        </div>

        {serverError ? (
          <FormAlert
            variant="error"
            title="Gagal memperbarui kata sandi"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        ) : null}

        {changePassword.isPending ? (
          <FormAlert
            variant="info"
            message="Memverifikasi dan memperbarui kata sandi Anda..."
          />
        ) : null}

        <fieldset
          disabled={changePassword.isPending}
          className="space-y-5 border-0 p-0"
        >
          <legend className="sr-only">Formulir ubah kata sandi</legend>
          <div className="max-w-md">
            <FormField
              control={passwordForm.control}
              name="oldPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[13px] font-medium">
                    Kata Sandi Saat Ini{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type={showOld ? "text" : "password"}
                        autoComplete="current-password"
                        enterKeyHint="next"
                        placeholder="Masukkan kata sandi saat ini"
                        className={portalPasswordInputClass}
                        {...field}
                      />
                    </FormControl>
                    <button
                      type="button"
                      aria-pressed={showOld}
                      aria-label={
                        showOld
                          ? "Sembunyikan kata sandi saat ini"
                          : "Tampilkan kata sandi saat ini"
                      }
                      onClick={() => setShowOld((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 sm:right-1.5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-foreground/65 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showOld ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              control={passwordForm.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[13px] font-medium">
                    Kata Sandi Baru <span className="text-destructive">*</span>
                  </FormLabel>
                  <p className="text-xs text-foreground/65">
                    Minimal 6 karakter, disarankan kombinasi huruf dan angka.
                  </p>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type={showNew ? "text" : "password"}
                        autoComplete="new-password"
                        enterKeyHint="next"
                        placeholder="Masukkan kata sandi baru"
                        className={portalPasswordInputClass}
                        {...field}
                      />
                    </FormControl>
                    <button
                      type="button"
                      aria-pressed={showNew}
                      aria-label={
                        showNew
                          ? "Sembunyikan kata sandi baru"
                          : "Tampilkan kata sandi baru"
                      }
                      onClick={() => setShowNew((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 sm:right-1.5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-foreground/65 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showNew ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={passwordForm.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[13px] font-medium">
                    Konfirmasi Kata Sandi Baru{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <p className="text-xs text-foreground/65">
                    Ketik ulang kata sandi baru untuk memastikan kesesuaian.
                  </p>
                  <div className="relative">
                    <FormControl>
                      <Input
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        enterKeyHint="done"
                        placeholder="Ketik ulang kata sandi baru"
                        className={portalPasswordInputClass}
                        {...field}
                      />
                    </FormControl>
                    <button
                      type="button"
                      aria-pressed={showConfirm}
                      aria-label={
                        showConfirm
                          ? "Sembunyikan konfirmasi kata sandi"
                          : "Tampilkan konfirmasi kata sandi"
                      }
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 sm:right-1.5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-foreground/65 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showConfirm ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </fieldset>

        <div className="flex flex-col border-t border-border/40 pt-5 sm:flex-row sm:justify-end">
          <Button
            type="submit"
            disabled={changePassword.isPending}
            className="min-h-11 sm:min-h-10 w-full cursor-pointer justify-center gap-1.5 rounded-xl bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-colors active:scale-[0.99] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
          >
            {changePassword.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {changePassword.isPending
                ? "Memperbarui..."
                : "Perbarui Kata Sandi"}
            </span>
          </Button>
        </div>
      </form>

      {/* Sesi & Keamanan Perangkat */}
      <section className="mt-8 flex flex-col justify-between gap-4 border-t border-border/40 pt-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h3 className="text-[14.5px] font-semibold tracking-tight text-foreground">
            Keluar dari Semua Perangkat
          </h3>
          <p className="max-w-xl text-[13px] leading-relaxed text-foreground/65">
            Akhiri seluruh sesi login yang aktif di komputer, tablet, atau ponsel
            lain secara bersamaan. Anda perlu masuk kembali di perangkat ini.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={isLoggingOutAll}
          onClick={() => setConfirmLogoutAll(true)}
          className="min-h-11 sm:min-h-10 w-full shrink-0 cursor-pointer justify-center gap-2 rounded-xl bg-destructive/10 px-4 text-[13.5px] font-medium text-red-700 transition-colors active:scale-[0.99] hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-300 sm:w-auto"
        >
          {isLoggingOutAll ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
          <span>Keluar Semua Perangkat</span>
        </Button>
      </section>

      <ConfirmDialog
        open={confirmLogoutAll}
        onOpenChange={setConfirmLogoutAll}
        title="Keluar dari Semua Perangkat?"
        description="Seluruh sesi login Anda di semua browser dan perangkat lain akan langsung dicabut. Anda akan diarahkan ke halaman login."
        confirmText="Ya, Keluar Semua"
        variant="destructive"
        onConfirm={handleLogoutAllDevices}
      />
    </Form>
  );
}
