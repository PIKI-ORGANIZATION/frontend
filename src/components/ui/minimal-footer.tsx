"use client";

import Image from "next/image";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import {
  WordmarkRevealFooter,
  type FooterColumn,
  type FooterLink,
  type FooterOffice,
  type FooterSocial,
} from "@/components/ui/wordmark-reveal-footer";

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Organisasi",
    links: [
      { label: "Tentang PIKI", href: "/organisasi" },
      { label: "Satu Data", href: "/satu-data" },
      { label: "Program Kerja", href: "/program-kerja" },
      { label: "Agenda Kegiatan", href: "/agenda" },
    ],
  },
  {
    title: "Publikasi",
    links: [
      { label: "Berita & Artikel", href: "/berita" },
      { label: "Galeri Kegiatan", href: "/galeri" },
      { label: "Pertanyaan Umum", href: "/faq" },
    ],
  },
  {
    title: "Keanggotaan",
    links: [
      { label: "Daftar Anggota", href: "/register" },
      { label: "Masuk Portal", href: "/login" },
      { label: "Portal Anggota & KTA", href: "/portal" },
    ],
  },
];

const FOOTER_OFFICES: FooterOffice[] = [
  // { city: "WIB · Jakarta", timeZone: "Asia/Jakarta" },
  // { city: "WITA · Makassar", timeZone: "Asia/Makassar" },
  // { city: "WIT · Jayapura", timeZone: "Asia/Jayapura" },
];

const FOOTER_SOCIALS: FooterSocial[] = [
  {
    label: "YouTube Official DPP PIKI",
    href: "https://www.youtube.com/@OfficialDPPPIKI",
    icon: <FaYoutube aria-hidden="true" />,
  },
  {
    label: "Instagram Official DPP PIKI",
    href: "https://www.instagram.com/official.dpppiki",
    icon: <FaInstagram aria-hidden="true" />,
  },
];

const FOOTER_LEGAL: FooterLink[] = [
  { label: "Hubungi Sekretariat", href: "/organisasi" },
  { label: "FAQ", href: "/faq" },
];

const PIKI_BRAND_MARK = (
  <Image
    src="/logo1.png"
    width={32}
    height={32}
    alt="Logo PIKI"
    className="size-8 object-contain"
  />
);

export function MinimalFooter() {
  return (
    <WordmarkRevealFooter
      wordmark="DPP PIKI"
      brand={{
        name: "DPP PIKI",
        href: "/",
        mark: PIKI_BRAND_MARK,
        blurb:
          "Wadah perhimpunan dan pergerakan kaum intelektual Kristen Indonesia untuk melayani gereja, masyarakat, bangsa, dan negara.",
      }}
      copyright="DPP Persatuan Intelegensia Kristen Indonesia. All rights reserved."
      columns={FOOTER_COLUMNS}
      // status={{
      //   label: "Layanan KTA Digital & Satu Data aktif",
      //   tone: "ok",
      // }}
      offices={FOOTER_OFFICES}
      socials={FOOTER_SOCIALS}
      legal={FOOTER_LEGAL}
      reflection
      reveal="inView"
      className="border-t border-border/50"
    />
  );
}
