"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { toast } from "sonner";
import ContactWithGlobe, {
  type ContactFormValues,
  type ContactLinkItem,
} from "@/components/ui/contact-with-globe";
import { apiFetch } from "@/lib/api";

interface PublicCabangContact {
  uuid: string;
  namaCabang: string;
  noWa?: string | null;
  email?: string | null;
  alamat?: string | null;
}

function normalizeWaHref(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `https://wa.me/62${digits.slice(1)}`;
  if (digits.startsWith("62")) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}`;
}

export function ContactSection() {
  const { data: dppContact } = useQuery({
    queryKey: ["public", "dpp-contact"],
    queryFn: async () => {
      try {
        const res = await apiFetch<{
          data?: { result?: PublicCabangContact[] } | PublicCabangContact[];
        }>("/cabang?isCabang=false&pageSize=5");
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.result)
            ? res.data.result
            : [];
        return (
          list.find((c) => c.namaCabang.toLowerCase().includes("dpp")) ??
          list[0] ??
          null
        );
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const contactItems = useMemo<ContactLinkItem[]>(() => {
    const items: ContactLinkItem[] = [];

    if (dppContact?.noWa?.trim()) {
      items.push({
        icon: FaWhatsapp,
        subLabel: "WhatsApp Resmi",
        label: dppContact.noWa.trim(),
        href: normalizeWaHref(dppContact.noWa.trim()),
        external: true,
      });
    }

    const email = dppContact?.email?.trim() || "sekretariat@dpp-piki.org";
    items.push({
      icon: Mail,
      subLabel: "Email Resmi",
      label: email,
      href: `mailto:${email}`,
    });

    items.push({
      icon: MapPin,
      subLabel: "Kantor Sekretariat DPP PIKI",
      label:
        dppContact?.alamat?.trim() ||
        "Graha Oikoumene, Lt. 3, Jl. Salemba Raya No. 10, Jakarta Pusat 10430, Indonesia",
    });

    return items;
  }, [dppContact]);

  const handleSubmitMessage = async (values: ContactFormValues) => {
    try {
      const subjectSuffix = values.organization.trim()
        ? ` — ${values.organization.trim()}`
        : "";
      await apiFetch("/form-pengaduan", {
        method: "POST",
        body: JSON.stringify({
          namaPelapor: values.fullName.trim(),
          emailPelapor: values.email.trim(),
          subjek: `Pesan Website${subjectSuffix}`,
          isiBadan: values.message.trim(),
          kategoriAduan: "UMUM",
        }),
      });
      toast.success(
        `Terima kasih ${values.fullName}, pesan Anda telah terkirim ke sekretariat DPP PIKI.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengirim pesan. Silakan coba kembali beberapa saat lagi.";
      toast.error(msg);
      throw err;
    }
  };

  return (
    <ContactWithGlobe
      badge="Kontak"
      title="Hubungi Kami"
      description="Punya pertanyaan atau ingin berkolaborasi dengan PIKI? Jangan ragu untuk mengirimkan pesan kepada sekretariat kami."
      infoTitle="Sekretariat & Saluran Resmi"
      infoDescription="Hubungi kami melalui kanal resmi di bawah ini atau kirimkan pesan langsung melalui formulir."
      contactItems={contactItems}
      formTitle="Kirim Pesan"
      formDescription="Lengkapi formulir berikut dan tim kami akan segera merespons."
      nameLabel="Nama Lengkap"
      namePlaceholder="Masukkan nama lengkap"
      organizationLabel="Asal Wilayah / Instansi"
      organizationPlaceholder="Contoh: DPD PIKI Jakarta"
      emailLabel="Alamat Email"
      emailPlaceholder="nama@email.com"
      messageLabel="Pesan Anda"
      messagePlaceholder="Tuliskan pesan, pertanyaan, atau penawaran kerja sama di sini..."
      submitLabel="Kirim Pesan"
      globeProps={{
        initialRotation: [-106.8456, 6.2088],
      }}
      onSubmitMessage={handleSubmitMessage}
    />
  );
}
