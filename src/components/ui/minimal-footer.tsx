import Image from "next/image";
import Link from "next/link";
import { FaInstagram, FaFacebook, FaYoutube, FaTwitter } from "react-icons/fa";

export function MinimalFooter() {
  const year = new Date().getFullYear();

  const company = [
    {
      title: "Tentang PIKI",
      href: "/organisasi",
    },
    {
      title: "Program Kerja",
      href: "/program-kerja",
    },
    {
      title: "Agenda Kegiatan",
      href: "/agenda",
    },
    {
      title: "Daftar Anggota",
      href: "/register",
    },
  ];

  const resources = [
    {
      title: "Satu Data",
      href: "/satu-data",
    },
    {
      title: "Berita & Artikel",
      href: "/berita",
    },
    {
      title: "Galeri Kegiatan",
      href: "/galeri",
    },
    {
      title: "Pertanyaan Umum",
      href: "/faq",
    },
  ];

  const socialLinks = [
    {
      icon: <FaYoutube className="size-4" />,
      link: "https://www.youtube.com/@OfficialDPPPIKI",
    },
    {
      icon: <FaInstagram className="size-4" />,
      link: "https://www.instagram.com/official.dpppiki",
    },
    {
      icon: <FaFacebook className="size-4" />,
      link: "https://facebook.com",
    },
    {
      icon: <FaTwitter className="size-4" />,
      link: "https://twitter.com",
    },
  ];

  return (
    <footer className="relative bg-background">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="h-px w-full bg-border/40" />
        <div className="grid grid-cols-6 gap-8 py-10 md:py-14">
          <div className="col-span-6 flex flex-col gap-5 md:col-span-4">
            <Link
              href="/"
              className="w-max opacity-90 transition-opacity hover:opacity-100"
            >
              <Image
                src="/logo1.png"
                width={40}
                height={40}
                alt="Logo PIKI"
                style={{ width: "auto", height: "auto" }}
              />
            </Link>
            <p className="max-w-sm text-balance text-sm leading-relaxed text-muted-foreground">
              Wadah perhimpunan dan pergerakan kaum intelektual Kristen
              Indonesia untuk melayani gereja, masyarakat, bangsa, dan negara.
            </p>
            <div className="flex items-center gap-2">
              {socialLinks.map((item, i) => (
                <a
                  key={i}
                  className="flex size-9 items-center justify-center rounded-full border border-black/[0.04] bg-card text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground dark:border-transparent"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={item.link}
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>
          <div className="col-span-3 w-full md:col-span-1">
            <span className="mb-3 block text-sm font-semibold text-foreground">
              Navigasi
            </span>
            <div className="flex flex-col gap-2.5">
              {resources.map(({ href, title }, i) => (
                <Link
                  key={i}
                  className="w-max text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
                  href={href}
                >
                  {title}
                </Link>
              ))}
            </div>
          </div>
          <div className="col-span-3 w-full md:col-span-1">
            <span className="mb-3 block text-sm font-semibold text-foreground">
              Organisasi
            </span>
            <div className="flex flex-col gap-2.5">
              {company.map(({ href, title }, i) => (
                <Link
                  key={i}
                  className="w-max text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
                  href={href}
                >
                  {title}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="h-px w-full bg-border/40" />
        <div className="flex flex-col justify-between gap-2 py-6">
          <p className="text-center text-xs text-muted-foreground">
            © <span className="font-mono tabular-nums">{year}</span> DPP
            Persatuan Intelegensia Kristen Indonesia. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
