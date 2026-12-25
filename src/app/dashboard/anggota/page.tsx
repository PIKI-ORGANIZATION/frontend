import { Suspense } from "react";
import { DaftarAnggotaView } from "./components/DaftarAnggotaView";

export default function AnggotaAdminPage() {
  return (
    <Suspense fallback={null}>
      <DaftarAnggotaView />
    </Suspense>
  );
}
