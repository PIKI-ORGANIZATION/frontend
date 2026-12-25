import type { Metadata } from "next";
import { ImportAnggotaView } from "./components/ImportAnggotaView";

export const metadata: Metadata = {
  title: "Import Massal Anggota | CMS PIKI",
  description:
    "Unggah data anggota, registrasi, dan akun secara massal melalui berkas Excel atau CSV dengan validasi dry-run.",
};

export default function ImportAnggotaPage() {
  return <ImportAnggotaView />;
}
