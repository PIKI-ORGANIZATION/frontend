import React from "react";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  CreditCard,
  Globe,
  FileText,
  Calendar,
  BookOpen,
  Image as ImageIcon,
  Network,
  UserCog,
  Settings,
  KeyRound,
  HelpCircle,
  Briefcase,
} from "lucide-react";
import { UserPayload } from "@/lib/utils";
import {
  canAccessDashboardPath,
  hasAnyPermission,
  hasRole,
  isSuperAdmin,
  ROLE_GROUPS,
} from "@/lib/rbac";
import type { SearchMenuItem } from "./ModalSearcMenu";

export type NavSubItem = {
  title: string;
  url?: string;
  icon?: React.ElementType;
  badge?: string | number;
  isUnderDevelopment?: boolean;
  requiredPermissions?: string[];
  requireSuperAdmin?: boolean;
};

export type NavItemData = {
  id: string;
  title: string;
  icon: React.ElementType;
  url?: string;
  badge?: string | number;
  items?: NavSubItem[];
  isUnderDevelopment?: boolean;
  requiredPermissions?: string[];
  requireSuperAdmin?: boolean;
};

export type NavGroupData = {
  heading: string;
  items: NavItemData[];
};

export function isRouteActive(url: string, pathname: string) {
  if (url === "/dashboard") {
    return pathname === "/dashboard";
  }
  if (url.includes("#")) {
    return pathname === url.split("#")[0];
  }
  return pathname === url || pathname.startsWith(url + "/");
}

export function isSubItemActive(
  subUrl: string,
  pathname: string,
  allSubUrls: string[],
) {
  if (subUrl === pathname) return true;

  const hasMoreSpecificMatch = allSubUrls.some(
    (otherUrl) =>
      otherUrl !== subUrl &&
      otherUrl.length > subUrl.length &&
      (pathname === otherUrl || pathname.startsWith(otherUrl + "/")),
  );
  if (hasMoreSpecificMatch) return false;

  return pathname.startsWith(subUrl + "/");
}

// Admin Navigation Groups (Standar CMS Nasional PIKI)
export const adminNavGroups: NavGroupData[] = [
  {
    heading: "Overview",
    items: [
      {
        id: "dashboard",
        title: "Dashboard Satu Data",
        icon: LayoutDashboard,
        url: "/dashboard",
      },
    ],
  },
  {
    heading: "Manajemen",
    items: [
      {
        id: "manajemen-keanggotaan",
        title: "Manajemen Keanggotaan",
        icon: Users,
        items: [
          {
            title: "Daftar Anggota",
            url: "/dashboard/anggota",
            icon: Users,
            requiredPermissions: [
              "ANGGOTA_READ",
              "SENIOR_READ",
              "MANAGE_ALL_CABANG",
            ],
          },
          {
            title: "Verifikasi Pendaftar",
            url: "/dashboard/verifikasi",
            icon: UserCheck,
            requiredPermissions: ["REGISTRASI_APPROVE"],
          },
        ],
      },
      {
        id: "manajemen-wilayah",
        title: "Wilayah & Cabang",
        icon: Network,
        url: "/dashboard/wilayah",
        requiredPermissions: [
          "MANAGE_ALL_CABANG",
          "CABANG_READ",
          "CABANG_UPDATE",
        ],
      },
      {
        id: "manajemen-akun",
        title: "Manajemen Akun",
        icon: KeyRound,
        url: "/dashboard/akun",
        requiredPermissions: ["AKUN_CREATE", "AKUN_UPDATE"],
      },
      {
        id: "manajemen-konten",
        title: "Manajemen Konten",
        icon: FileText,
        items: [
          {
            title: "CMS Landing Page",
            url: "/dashboard/konten/landing",
            icon: Globe,
            requiredPermissions: [
              "SEJARAH_MANAGE",
              "APP_SETTING_MANAGE",
              "MANAGE_ALL_CABANG",
            ],
          },
          {
            title: "CMS Berita",
            url: "/dashboard/berita",
            icon: FileText,
            requiredPermissions: [
              "NEWS_UTAMA_READ",
              "NEWS_UTAMA_CREATE",
              "NEWS_UTAMA_UPDATE",
            ],
          },
          {
            title: "CMS Data Pengurus",
            url: "/dashboard/pengurus",
            icon: UserCog,
            requiredPermissions: [
              "STRUKTUR_READ",
              "STRUKTUR_UPDATE",
              "MANAGE_ALL_CABANG",
            ],
          },
          {
            title: "CMS Galeri",
            url: "/dashboard/galeri",
            icon: ImageIcon,
            requiredPermissions: [
              "GALERI_MANAGE",
              "GALERI_READ",
              "MANAGE_ALL_CABANG",
            ],
          },
          {
            title: "CMS FAQ",
            url: "/dashboard/faq",
            icon: HelpCircle,
            requiredPermissions: [
              "FAQ_READ",
              "FAQ_CREATE",
              "FAQ_UPDATE",
              "FAQ_ARCHIVE",
              "FAQ_MANAGE",
              "MANAGE_ALL_CABANG",
            ],
          },
          {
            title: "CMS Program Kerja",
            url: "/dashboard/program-kerja",
            icon: Calendar,
            requiredPermissions: ["PROGRAM_MANAGE", "MANAGE_ALL_CABANG"],
          },
          {
            title: "CMS Agenda",
            url: "/dashboard/agenda",
            icon: BookOpen,
            requiredPermissions: ["AGENDA_MANAGE", "MANAGE_ALL_CABANG"],
          },
          {
            title: "CMS Bidang Profesi",
            url: "/dashboard/bidang-profesi",
            icon: Briefcase,
            requiredPermissions: ["BIDANG_PROFESI_MANAGE", "MANAGE_ALL_CABANG"],
          },
        ],
      },
    ],
  },
];

// Member Navigation Groups (Portal Anggota)
export const memberNavGroups: NavGroupData[] = [
  {
    heading: "Portal Anggota",
    items: [
      {
        id: "portal-dashboard",
        title: "Dashboard Pribadi",
        icon: LayoutDashboard,
        url: "/portal",
      },
      {
        id: "portal-kta",
        title: "KTA Digital Resmi",
        icon: CreditCard,
        url: "/portal#kta",
      },
      {
        id: "portal-pengaturan",
        title: "Pengaturan Profil",
        icon: Settings,
        url: "/portal/pengaturan",
      },
    ],
  },
];

function canAccessNavEntry(
  entry: {
    url?: string;
    requiredPermissions?: string[];
    requireSuperAdmin?: boolean;
  },
  user: UserPayload | null | undefined,
): boolean {
  if (entry.requireSuperAdmin && !isSuperAdmin(user)) {
    return false;
  }
  if (entry.url && entry.url.startsWith("/dashboard")) {
    return canAccessDashboardPath(entry.url, user);
  }
  if (entry.requiredPermissions && entry.requiredPermissions.length > 0) {
    return hasAnyPermission(user, entry.requiredPermissions);
  }
  return true;
}

function filterNavGroupsByPermission(
  groups: NavGroupData[],
  user: UserPayload | null | undefined,
): NavGroupData[] {
  return groups
    .map((group) => {
      const visibleItems = group.items
        .map((item) => {
          if (!canAccessNavEntry(item, user)) return null;

          if (item.items && item.items.length > 0) {
            const visibleSubItems = item.items.filter((sub) =>
              canAccessNavEntry(sub, user),
            );
            if (visibleSubItems.length === 0) return null;
            return { ...item, items: visibleSubItems };
          }

          return item;
        })
        .filter((item): item is NavItemData => item !== null);

      return { ...group, items: visibleItems };
    })
    .filter((group) => group.items.length > 0);
}

export function getVisibleNavGroups(
  user: UserPayload | null | undefined,
): NavGroupData[] {
  const isAdmin = hasRole(user, ROLE_GROUPS.ADMINS);
  if (!isAdmin) return memberNavGroups;
  return filterNavGroupsByPermission(adminNavGroups, user);
}

export function getSearchableNavItems(
  user: UserPayload | null | undefined,
): SearchMenuItem[] {
  const navGroups = getVisibleNavGroups(user);
  const result: SearchMenuItem[] = [];

  navGroups.forEach((group) => {
    group.items.forEach((item) => {
      if (item.items && item.items.length > 0) {
        item.items.forEach((sub) => {
          result.push({
            id: `${item.id}-${sub.title}`,
            title: `${item.title} › ${sub.title}`,
            url: sub.url,
            isUnderDevelopment: sub.isUnderDevelopment || !sub.url,
            icon: sub.icon || item.icon,
            group: group.heading,
          });
        });
      } else {
        result.push({
          id: item.id,
          title: item.title,
          url: item.url,
          isUnderDevelopment: item.isUnderDevelopment || !item.url,
          icon: item.icon,
          group: group.heading,
        });
      }
    });
  });

  return result;
}
