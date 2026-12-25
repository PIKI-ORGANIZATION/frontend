"use client";

import * as React from "react";
import { useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";
import { AlertCircle, ArrowRight, Headphones, Loader2, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GlobeWireframe,
  type GlobeWireframeProps,
} from "@/components/ui/globe-wireframe";
import { cn } from "@/lib/utils";

const smoothEase = [0.25, 0.1, 0.25, 1] as const;

export interface ContactLinkItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  subLabel?: string;
  href?: string;
  external?: boolean;
}

export interface ContactFormValues {
  fullName: string;
  organization: string;
  email: string;
  message: string;
}

const DEFAULT_CONTACT_LINKS: ContactLinkItem[] = [
  {
    icon: Mail,
    label: "contact@yoursaas.ai",
    href: "mailto:contact@yoursaas.ai",
  },
  {
    icon: Phone,
    label: "+1 (800) 321 XX21",
    href: "tel:+18003214321",
  },
  {
    icon: Headphones,
    label: "support@yoursaas.ai",
    href: "mailto:support@yoursaas.ai",
  },
];

const FormDots = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive>
>(({ className, orientation = "horizontal", ...props }, ref) => {
  const isHorizontal = orientation === "horizontal";
  return (
    <SeparatorPrimitive
      ref={ref}
      orientation={orientation}
      className={cn(
        "shrink-0 flex items-center justify-center overflow-hidden",
        isHorizontal ? "w-full" : "h-full",
        className,
      )}
      {...props}
    >
      <div
        className={cn("relative", isHorizontal ? "w-full h-4" : "h-full w-4")}
      >
        <div
          className="absolute inset-0 bg-repeat text-muted-foreground/40"
          style={{
            backgroundImage:
              "radial-gradient(circle, currentColor 0.8px, transparent 0.8px)",
            backgroundSize: isHorizontal ? "6px 100%" : "100% 6px",
            maskImage: isHorizontal
              ? "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)"
              : "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
          }}
        />
      </div>
    </SeparatorPrimitive>
  );
});
FormDots.displayName = "FormDots";

export interface ContactWithGlobeProps {
  badge?: string;
  title?: string;
  description?: string;
  infoTitle?: string;
  infoDescription?: string;
  contactItems?: ContactLinkItem[];
  formTitle?: string;
  formDescription?: string;
  nameLabel?: string;
  namePlaceholder?: string;
  organizationLabel?: string;
  organizationPlaceholder?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  messageLabel?: string;
  messagePlaceholder?: string;
  submitLabel?: string;
  globeProps?: Partial<GlobeWireframeProps>;
  onSubmitMessage?: (values: ContactFormValues) => Promise<void> | void;
  className?: string;
}

const INPUT_CLASS =
  "w-full rounded-xl border border-transparent bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] text-foreground placeholder:text-muted-foreground/75 outline-none transition-colors focus:border-primary/40 focus:bg-card aria-[invalid=true]:border-destructive/60 dark:border-transparent dark:bg-dashboard-surface dark:focus:border-primary/50 dark:focus:bg-card";

type ContactFieldKey = "fullName" | "email" | "message";
type ContactFieldErrors = Partial<Record<ContactFieldKey, string>>;

function validateContactField(
  key: ContactFieldKey,
  rawValue: string,
): string | undefined {
  const val = rawValue.trim();
  if (key === "fullName") {
    if (!val) return "Nama lengkap wajib diisi.";
    if (val.length < 2) return "Nama lengkap minimal 2 karakter.";
  }
  if (key === "email") {
    if (!val) return "Alamat email wajib diisi.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      return "Format alamat email belum valid.";
    }
  }
  if (key === "message") {
    if (!val) return "Pesan wajib diisi.";
    if (val.length < 10) return "Tuliskan pesan minimal 10 karakter.";
  }
  return undefined;
}

export default function ContactWithGlobe({
  title = "Contact us",
  description = "We are always looking for ways to improve our products and services. Contact us and let us know how we can help you.",
  infoTitle = "Get in touch",
  infoDescription = "Reach out via any channel below. We typically reply within one business day.",
  contactItems = DEFAULT_CONTACT_LINKS,
  formTitle = "Send a message",
  formDescription = "Fill out the form and we'll get back to you promptly.",
  nameLabel = "Full Name",
  namePlaceholder = "Nama lengkap Anda",
  organizationLabel = "Organization",
  organizationPlaceholder = "Asal instansi / cabang",
  emailLabel = "Email Address",
  emailPlaceholder = "nama@email.com",
  messageLabel = "Message",
  messagePlaceholder = "Tuliskan pesan Anda di sini",
  submitLabel = "Submit",
  globeProps,
  onSubmitMessage,
  className,
}: ContactWithGlobeProps) {
  const formId = useId();
  const [values, setValues] = useState<ContactFormValues>({
    fullName: "",
    organization: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactFieldKey, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handleFieldChange = (
    key: keyof ContactFormValues,
    nextVal: string,
  ) => {
    setValues((prev) => ({ ...prev, [key]: nextVal }));
    if (
      (key === "fullName" || key === "email" || key === "message") &&
      errors[key]
    ) {
      const nextErr = validateContactField(key, nextVal);
      if (!nextErr) {
        setErrors((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
      }
    }
  };

  const handleFieldBlur = (key: ContactFieldKey) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateContactField(key, values[key]);
    setErrors((prev) => {
      const copy = { ...prev };
      if (err) copy[key] = err;
      else delete copy[key];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ContactFieldErrors = {};
    const keys: ContactFieldKey[] = ["fullName", "email", "message"];
    for (const k of keys) {
      const err = validateContactField(k, values[k]);
      if (err) nextErrors[k] = err;
    }
    setTouched({ fullName: true, email: true, message: true });
    setErrors(nextErrors);

    if (nextErrors.fullName) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.message) {
      messageRef.current?.focus();
      return;
    }

    if (!onSubmitMessage) return;
    setIsSubmitting(true);
    try {
      await onSubmitMessage(values);
      setValues({ fullName: "", organization: "", email: "", message: "" });
      setErrors({});
      setTouched({});
    } finally {
      setIsSubmitting(false);
    }
  };

  const nameError = touched.fullName ? errors.fullName : undefined;
  const emailError = touched.email ? errors.email : undefined;
  const messageError = touched.message ? errors.message : undefined;

  return (
    <section
      className={cn(
        "relative w-full overflow-hidden border-t border-border/40 bg-background py-20 md:py-28",
        className,
      )}
    >
      <div className="relative mx-auto max-w-7xl px-5 md:px-10">
        {/* Header */}
        <div className="mb-12 flex flex-col items-center gap-4 text-center md:mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.12, ease: smoothEase }}
            className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl lg:text-6xl"
          >
            {title}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.24, ease: smoothEase }}
            className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base"
          >
            {description}
          </motion.p>
        </div>

        {/* 2-Column Content */}
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Left: Info + Interactive Wireframe Globe */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.15, ease: smoothEase }}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xl font-semibold text-foreground">
                {infoTitle}
              </h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {infoDescription}
              </p>
            </div>

            <div className="flex flex-col gap-3.5">
              {contactItems.map((item, i) => {
                const Icon = item.icon;
                const inner = (
                  <>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/[0.04] bg-card transition-colors duration-200 group-hover:bg-primary/10 dark:border-transparent">
                      <Icon className="h-4 w-4 text-muted-foreground transition-colors duration-200 group-hover:text-primary" />
                    </div>
                    <div className="flex min-w-0 flex-col">
                      {item.subLabel && (
                        <span className="text-xs font-medium text-muted-foreground">
                          {item.subLabel}
                        </span>
                      )}
                      <span className="text-sm leading-snug text-foreground/85 transition-colors duration-200 group-hover:text-primary">
                        {item.label}
                      </span>
                    </div>
                  </>
                );

                return (
                  <motion.div
                    key={`${item.label}-${i}`}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.45,
                      delay: 0.25 + i * 0.08,
                      ease: smoothEase,
                    }}
                  >
                    {item.href ? (
                      <a
                        href={item.href}
                        target={item.external ? "_blank" : undefined}
                        rel={item.external ? "noopener noreferrer" : undefined}
                        className="group flex w-fit items-start gap-3"
                      >
                        {inner}
                      </a>
                    ) : (
                      <div className="group flex w-fit items-start gap-3">
                        {inner}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Cropped Rotating Globe */}
            <div className="relative mt-2 h-56 overflow-hidden">
              <GlobeWireframe
                className="absolute left-0 top-0 aspect-square w-full max-w-full text-foreground/70"
                variant="wireframesolid"
                autoRotate
                autoRotateSpeed={0.45}
                strokeWidth={0.6}
                graticuleOpacity={0.12}
                {...globeProps}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background to-transparent" />
            </div>
          </motion.div>

          {/* Right: Contact Form Card */}
          <motion.form
            noValidate
            aria-busy={isSubmitting}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.25, ease: smoothEase }}
            className="flex flex-col gap-5 rounded-2xl border border-black/[0.04] bg-card p-6 sm:p-8 dark:border-transparent"
          >
            <div>
              <h3 className="mb-0.5 text-lg font-semibold tracking-tight text-card-foreground">
                {formTitle}
              </h3>
              <p className="text-sm text-muted-foreground">{formDescription}</p>
            </div>

            <FormDots />

            <fieldset disabled={isSubmitting} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${formId}-name`}
                    className="text-[13px] font-medium text-foreground"
                  >
                    {nameLabel} <span className="text-destructive">*</span>
                  </label>
                  <input
                    ref={nameRef}
                    id={`${formId}-name`}
                    type="text"
                    value={values.fullName}
                    onChange={(e) =>
                      handleFieldChange("fullName", e.target.value)
                    }
                    onBlur={() => handleFieldBlur("fullName")}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={
                      nameError ? `${formId}-name-error` : undefined
                    }
                    placeholder={namePlaceholder}
                    className={cn(INPUT_CLASS, "h-10")}
                  />
                  {nameError ? (
                    <p
                      id={`${formId}-name-error`}
                      className="inline-flex items-center gap-1.5 text-xs text-destructive"
                    >
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{nameError}</span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${formId}-org`}
                    className="text-[13px] font-medium text-foreground"
                  >
                    {organizationLabel}
                  </label>
                  <input
                    id={`${formId}-org`}
                    type="text"
                    value={values.organization}
                    onChange={(e) =>
                      handleFieldChange("organization", e.target.value)
                    }
                    placeholder={organizationPlaceholder}
                    className={cn(INPUT_CLASS, "h-10")}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${formId}-email`}
                  className="text-[13px] font-medium text-foreground"
                >
                  {emailLabel} <span className="text-destructive">*</span>
                </label>
                <input
                  ref={emailRef}
                  id={`${formId}-email`}
                  type="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={values.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  onBlur={() => handleFieldBlur("email")}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={
                    emailError ? `${formId}-email-error` : undefined
                  }
                  placeholder={emailPlaceholder}
                  className={cn(INPUT_CLASS, "h-10")}
                />
                {emailError ? (
                  <p
                    id={`${formId}-email-error`}
                    className="inline-flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{emailError}</span>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${formId}-msg`}
                  className="text-[13px] font-medium text-foreground"
                >
                  {messageLabel} <span className="text-destructive">*</span>
                </label>
                <textarea
                  ref={messageRef}
                  id={`${formId}-msg`}
                  rows={4}
                  value={values.message}
                  onChange={(e) => handleFieldChange("message", e.target.value)}
                  onBlur={() => handleFieldBlur("message")}
                  aria-invalid={Boolean(messageError)}
                  aria-describedby={
                    messageError ? `${formId}-msg-error` : undefined
                  }
                  placeholder={messagePlaceholder}
                  className={cn(INPUT_CLASS, "resize-none py-3")}
                />
                {messageError ? (
                  <p
                    id={`${formId}-msg-error`}
                    className="inline-flex items-center gap-1.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{messageError}</span>
                  </p>
                ) : null}
              </div>
            </fieldset>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="group h-10 w-fit cursor-pointer gap-2 rounded-full bg-primary px-6 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{isSubmitting ? "Mengirim..." : submitLabel}</span>
              {!isSubmitting ? (
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              ) : null}
            </Button>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
