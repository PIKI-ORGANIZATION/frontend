# Frontend Style Guide & Design Principles

**Proyek:** PIKI Web App & CMS Nasional (`frontend/`)

Panduan ini adalah *Single Source of Truth* untuk desain UI/UX, token warna, komponen reusable, dan standar penulisan kode di seluruh halaman publik, autentikasi, dan Admin Dashboard (`/dashboard/*`).

---

## 1. Struktur Folder Utama

```text
frontend/src/
├── app/
│   ├── (auth)/                  # Halaman Login & Register
│   ├── dashboard/               # Admin Dashboard & CMS (3-panel floating shell)
│   │   ├── anggota/             # Daftar Anggota
│   │   ├── verifikasi/          # Verifikasi Pendaftar
│   │   ├── wilayah/             # Manajemen Wilayah & Cabang (DPD, DPC, Profil Cabang)
│   │   ├── akun/                # Manajemen Akun & Akses
│   │   ├── konten/landing/      # CMS Landing Page (Linimasa, Hero, Tentang & Visi-Misi)
│   │   ├── berita/              # CMS Berita & Editor Artikel
│   │   ├── pengurus/            # CMS Kepengurusan & Struktur Organisasi
│   │   ├── galeri/              # CMS Galeri & Dokumentasi Kegiatan
│   │   └── faq/                 # CMS Pertanyaan Umum (FAQ)
│   └── globals.css              # Design tokens, dark mode, sliding tabs, shimmer skeleton
├── components/
│   ├── dashboard/
│   │   ├── ui/
│   │   │   ├── dashboard-primitives.tsx  # Shell, Header, Card, Metric, Tabs, Input/Button classes
│   │   │   └── dashboard-sheet.tsx       # Slide-Over Drawer (motion/react), DetailSection, StatusDotPill
│   │   ├── AppSidebar.tsx
│   │   ├── DashboardHeader.tsx
│   │   └── AccessDeniedState.tsx
│   ├── data-table/              # Reusable TanStack Table toolbar, header, pagination
│   └── ui/                      # Base Shadcn / Base UI primitives, SearchableSelect, ConfirmDialog, Skeletons
├── features/                    # Feature modules (hooks, types, utils per domain)
├── hooks/                       # Shared hooks (useCurrentUser, useDebounce, api/*)
└── lib/                         # API client, RBAC helpers, formatters
```

---

## 2. Prinsip Desain & Anti-AI-Slop

1. **Flat Soft-Surface, Tanpa Drop Shadow:**
   - Seluruh halaman `/dashboard/*` memakai arsitektur **3-panel floating shell** tanpa border luar dan tanpa drop shadow (`shadow-none`).
   - Kontras lapisan dicapai lewat perbedaan permukaan (*surface layering*), bukan bayangan tebal atau glassmorphism.
2. **Anti-AI-Slop (Wajib Dipatuhi):**
   - **Jangan** menaruh badge dekoratif (mis. `Cakupan DPP`, `Redaksi DPP`) di sebelah `<h1>`. Masukkan informasi cakupan secara natural ke deskripsi/subjudul halaman.
   - **Jangan** menaruh ikon dekoratif di judul kartu (`DashboardSurfaceCard`), judul modal, atau judul Slide-Over Drawer.
   - **Jangan** memakai ikon `Sparkles`, titik `animate-pulse`, tombol `border-dashed`, glow blob, atau label enum database mentah (`PHOTO`, `INSTAGRAM`, `PUBLISHED`) di UI.
   - **Jangan** menumpuk 3–4 badge kotak pada satu baris kartu/tabel. Gunakan **maksimal 1 `StatusDotPill`** untuk status, dan pisahkan metadata lain dengan titik tengah (`·`).
   - **Jangan** menampilkan UUID mentah di detail panel pengguna.
   - Gunakan **Title Case** pada seluruh header tabel (bukan `UPPERCASE` kaku).
   - Gunakan bahasa Indonesia yang konsisten untuk label status (`Tayang`, `Draf`, `Arsip`, `Aktif`, `Nonaktif`).
3. **Kode Modular & Reusable:**
   - Hindari file monolitik. Gunakan primitif bersama dari `dashboard-primitives.tsx` dan `dashboard-sheet.tsx`.

---

## 3. Palet Warna & Surface Tokens (`globals.css`)

| Token / Kelas | Light Mode | Dark Mode | Kegunaan |
| :--- | :--- | :--- | :--- |
| **Primary (`--primary`)** | `#0b59a1` | `#0b59a1` | Warna identitas PIKI, tombol utama, tab aktif |
| **Outer Canvas (`dashboard/layout.tsx`)** | `bg-white` (`#ffffff`) | `dark:bg-[#090a0b]` | Kanvas luar di belakang 3 panel floating |
| **Dashboard Surface (`bg-dashboard-surface`)** | `#f7f7f7` | `#121414` | Sidebar, Header, Main container, & latar input/filter recessed |
| **Card Surface (`bg-card`)** | `#ffffff` | `#1b1c1f` | Kartu konten utama & pill tabs di atas `bg-dashboard-surface` |
| **Card Border (Dark)** | `border-black/[0.04]` | `dark:border-transparent` | Murni borderless berbasis kontras tonal (tanpa garis kotak & tanpa shadow) |

### Konvensi Warna Status (`StatusDotPill`)
Selalu gunakan komponen `StatusDotPill` dari `@/components/dashboard/ui/dashboard-sheet`:
- `tone="positive"` (Emerald): Tayang, Aktif, Terverifikasi, Terbit
- `tone="warning"` (Amber): Draf, Menunggu Verifikasi, Unggulan
- `tone="danger"` (Rose): Ditolak, Dicabut, Nonaktif Kritis
- `tone="info"` (Blue): Informasi kategori / tingkat
- `tone="neutral"` (Muted): Arsip, Nonaktif

---

## 4. Tipografi & Skala Ukuran

- **Font Utama:** `Geist` / `Inter` (`font-sans`).
- **Angka & Kode:** Selalu gunakan `font-mono tabular-nums` untuk statistik, jumlah, urutan (`#1`), tahun/periode, dan durasi.
- **Skala Standar Dashboard:**
  - Judul Halaman (`DashboardPageHeader`): `text-2xl sm:text-[28px] font-semibold tracking-tight`
  - Deskripsi Halaman: `text-sm text-muted-foreground`
  - Judul Kartu (`DashboardSurfaceCard`): `text-base font-semibold tracking-tight`
  - Judul Baris / Item: `text-[14px]`–`text-[15px] font-semibold`
  - Input / Select / Button: `text-[13.5px]`, tinggi `h-10`
  - Sidebar Nav: `15px`, Header tinggi `72px`, tidak ada site footer di dalam `/dashboard/*`.

---

## 5. Primitif Reusable Dashboard (Wajib Dipakai)

### A. Layout, Header, Kartu & Tab (`@/components/dashboard/ui/dashboard-primitives`)
- **`DashboardPageShell`**: Wrapper standar halaman (`mx-auto w-full max-w-[1440px] space-y-6 py-4 sm:py-5 lg:py-6`).
- **`DashboardPageHeader`**: Header bersih (`title`, `description`, `actions`).
- **`DashboardSurfaceCard`**: Kartu konten (`rounded-2xl bg-card border border-black/[0.04] dark:border-transparent p-5 sm:p-6`, tanpa shadow).
- **`DashboardMetricCard` & `DashboardMetricCardSkeleton`**: Kartu KPI bersih.
- **`DashboardTabsList` & `DashboardTabsTrigger`**: Tab pill 1 baris dengan CSS Anchor Positioning sliding `--primary` pill (`.dashboard-tabs-list` di `globals.css`).
- **Unified List / Table Card**: Untuk halaman daftar dengan filter, satukan toolbar filter dan daftar/tabel di dalam satu kartu:
  ```tsx
  <div className="overflow-hidden rounded-2xl border border-black/[0.04] bg-card dark:border-transparent">
    {/* Toolbar filter dengan border-b border-border/50 */}
    {/* Isi tabel atau list dengan divide-y divide-border/40 */}
  </div>
  ```

### B. Shared Field & Button Classes (`@/components/dashboard/ui/dashboard-primitives`)
- **`dashboardInputClass`**: `h-10 rounded-xl border-transparent bg-dashboard-surface px-3.5 text-[13.5px] ...`
- **`dashboardSelectTriggerClass`**: `h-10 rounded-xl border-transparent bg-dashboard-surface px-3.5 text-[13.5px] ...` (dipakai untuk `SelectTrigger`, `SearchableSelect` `triggerClassName`, dan `PopoverTrigger` filter).
- **`dashboardPrimaryButtonClass`**: Tombol aksi utama berbentuk pill (`h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground`).
- **`dashboardGhostButtonClass`**: Tombol sekunder/batal berbentuk pill (`h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium`).
- **Menu Aksi Baris (`⋮`)**: Gunakan tombol circular `size-8 rounded-full` dengan `DropdownMenuContent className="min-w-44 rounded-xl"` dan `DropdownMenuItem className="cursor-pointer rounded-lg"`.

### C. Modal vs Slide-Over Drawer (`@/components/dashboard/ui/dashboard-sheet`)
Gunakan aturan pemilihan berikut secara konsisten:
1. **Slide-Over Drawer (`DashboardDetailSheet`)** — untuk:
   - Inspeksi detail data (`AnggotaDetailModal`, `ReviewModal`, `PengurusDetailDrawer`, `GaleriDetailDrawer`).
   - Form kompleks, multi-langkah (wizard), atau memiliki banyak dropdown pencarian / preview media (`CabangEditorDialog`, `AkunEditorDialog`, `HistoryEditorDialog`, `PengurusEditorDialog`, `GaleriEditorDialog`).
   - **Karakteristik wajib:** Tepi tajam (`rounded-none`), animasi slide penuh kanan↔kiri via `motion/react` (tanpa fade pada panel), ukuran `size="md"` (`580px`) atau `size="lg"` (`700–740px`), dan gunakan `useSheetSession(open)` untuk reset state form saat dibuka ulang.
   - Di dalam `DetailSection`, bungkus `DetailField` dengan `<dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">`.
2. **Focused Center Modal (`DialogContent`)** — hanya untuk:
   - Form singkat ≤ 5 field (`DpdEditorDialog`, `DpcEditorDialog`, `LinkCabangDialog`, `AssignAdminCabangDialog`, `PeriodeEditorDialog`, `FaqEditorDialog`).
   - **Karakteristik wajib:** `rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-border/60`, tanpa ikon dekoratif di judul, tombol footer pill.
3. **Konfirmasi Destruktif (`ConfirmDialog`)**:
   - Gunakan `@/components/ui/confirm-dialog` untuk semua dialog konfirmasi hapus/arsip.

---

## 6. Standar Formulir, Validasi, Date Picker & Loading

1. **Non-Native Validation + Accessible Inline Errors (Wajib):**
   - Selalu tambahkan `noValidate` pada seluruh `<form>` agar tidak memunculkan popup validasi bawaan browser.
   - **Timing validasi:** Validasi field pada `onBlur` & `onSubmit`, lalu bersihkan error segera pada `onChange` begitu nilainya valid (jangan memunculkan error saat user baru mengetik).
   - **Aksesibilitas & indikator non-warna:** Set `aria-invalid={Boolean(error)}`, hubungkan `aria-describedby` **hanya saat error tampil**, sertakan ikon `AlertCircle` di depan teks error inline, tampilkan ringkasan/error server memakai `FormAlert` (`@/components/ui/form-alert`), dan **pindahkan fokus ke field invalid pertama** saat submit gagal.
   - Gunakan `extractCmsFieldErrors(error)` dari `@/lib/cms` untuk memetakan error Zod backend (`400 fieldErrors`) langsung ke field terkait.
2. **Loading State Formulir:**
   - Set `aria-busy={pending}` pada `<form>`, bungkus kontrol dengan `<fieldset disabled={pending}>` untuk mencegah double-submit, tampilkan banner `FormAlert variant="info"` + spinner tombol saat menyimpan, dan tampilkan placeholder loading (`"Memuat ..."`) + `disabled` pada dropdown master data yang masih fetching.
3. **Date Picker Reusable (Dilarang `<input type="date">` bawaan browser):**
   - Selalu gunakan **`DatePickerField`** (`@/components/ui/date-picker-field`) berbasis `Popover` + `Calendar` (`react-day-picker`) dengan format `YYYY-MM-DD` (bebas timezone drift) dan dukungan `minDate`, `clearable`, serta `ariaInvalid`.
4. **Input Numerik / Identifier:**
   - Untuk tahun, urutan, atau kode angka, gunakan `type="text" inputMode="numeric"` (hindari `type="number"` yang rentan scroll tak sengaja). Untuk slug/URL/kode, tambahkan `autoCorrect="off" autoCapitalize="none" spellCheck={false}`.
5. **Dropdown Pencarian:** Gunakan `SearchableSelect` (`@/components/ui/searchable-select`) untuk opsi wilayah, cabang, periode, anggota, jabatan, atau daftar panjang lainnya.
6. **Skeleton Loading:** Selalu gunakan preset shimmer dari `@/components/ui/skeleton-presets` (`SkeletonPageHeader`, `SkeletonTablePage`, `SkeletonTableRows`, `SkeletonMediaGrid`, `SkeletonArticleList`, `SkeletonList`, `SkeletonFormWithPreview`) di dalam `DashboardPageShell`.
7. **React 19 & Base UI Hygiene:**
   - Hindari `setState` sinkron di dalam `useEffect` dan hindari membaca `ref.current` saat render.
   - Untuk `@base-ui/react/tabs`, selector aktif adalah `data-[active]` / `aria-[selected=true]` (sudah ditangani di `tabs.tsx` & `globals.css`).
   - Untuk animasi `motion/react` di dalam `AnimatePresence`, pastikan child langsung memiliki `key` (jangan dibungkus Fragment tanpa key).
