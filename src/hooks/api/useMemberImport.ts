import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, authorizedFetch, ApiError } from "@/lib/api";

export type ActivationMode = "DIRECT_ACTIVE" | "PENDING_VERIFICATION";

export interface ValidatedImportRow {
  rowNumber: number;
  namaLengkap: string;
  tanggalLahir: string;
  email: string;
  noWa: string;
  alamatKtp: string;
  alamatDomisili: string;
  kotaDomisili: string;
  tingkatPendidikan: string;
  bidangProfesi: string;
  pekerjaan: string;
  motivasiBergabung: string;
  dpc: string;
  customNoKta: string;
  status: "VALID" | "ERROR";
  errors: string[];
  resolvedDpc: string | null;
  resolvedDpd: string | null;
  normalizedPendidikan: string | null;
  normalizedTanggalLahir: string | null;
  normalizedNoWa: string;
}

export interface ImportPreviewData {
  previewToken: string;
  fileName: string;
  fileType: "XLSX" | "CSV";
  createdAt: string;
  summary: {
    total: number;
    valid: number;
    invalid: number;
    duplicateEmail: number;
    duplicateNoKta: number;
  };
  rows: ValidatedImportRow[];
}

export interface ImportBatchItem {
  id: string;
  fileName: string;
  fileType: "XLSX" | "CSV";
  activationMode: ActivationMode;
  sendEmail: boolean;
  totalRows: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  status: "PROCESSING" | "COMPLETED" | "FAILED";
  jobId?: string | null;
  createdAt: string;
  completedAt?: string | null;
  credentialsDownloadedAt?: string | null;
  credentialsAvailable: boolean;
  uploadedBy?: {
    uuid: string;
    username: string;
    email: string;
  } | null;
  errorSummary?: Array<{
    rowNumber: number;
    email: string;
    namaLengkap: string;
    message: string;
  }> | null;
  progress?: {
    processed: number;
    total: number;
    percent: number;
    successCount: number;
    failedCount: number;
  };
}

export interface CreateCmsAnggotaPayload {
  namaLengkap: string;
  tanggalLahir: string;
  email: string;
  noWa: string;
  alamatKtp?: string;
  alamatDomisili: string;
  kotaDomisili?: string;
  tingkatPendidikan: string;
  bidangProfesi?: string;
  pekerjaan?: string;
  motivasiBergabung?: string;
  jenisPengajuan?: "ANGGOTA" | "PENGURUS";
  tingkatKeanggotaan?: "DPP" | "DPD" | "DPC";
  kodeProvinsiKtp?: string;
  provinsiKtp?: string;
  kodeKabupatenKtp?: string;
  kabupatenKotaKtp?: string;
  dpc?: string;
  dpd?: string;
  kode_provinsi?: string;
  kode_kabupaten?: string;
  cabangUuid?: string;
  customNoKta?: string;
  activationMode: ActivationMode;
  sendEmail: boolean;
}

export interface CreateCmsAnggotaResult {
  registrasiId: string;
  anggotaUuid: string | null;
  akunUuid: string | null;
  noKta: string | null;
  username: string | null;
  plainPassword: string | null;
  email: string;
  namaLengkap: string;
  dpc: string | null;
  dpd: string | null;
  statusVerifikasi: string;
  sumberPendaftaran: "CMS_MANUAL";
}

function triggerBlobDownload(blob: Blob, fallbackFilename: string, contentDisposition?: string | null) {
  let filename = fallbackFilename;
  if (contentDisposition) {
    const match = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition);
    if (match?.[1]) {
      filename = match[1].replace(/['"]/g, "").trim();
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function parseErrorResponse(res: Response, fallback: string): Promise<string> {
  try {
    const json = await res.json();
    return json?.message || json?.error || fallback;
  } catch {
    return fallback;
  }
}

export async function downloadImportTemplate(format: "xlsx" | "csv"): Promise<void> {
  const res = await authorizedFetch(`/anggotas/import/template?format=${format}`, {
    method: "GET",
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, "Gagal mengunduh template."));
  }
  const blob = await res.blob();
  const fallback =
    format === "csv"
      ? "Template_Import_Anggota_PIKI.csv"
      : "Template_Import_Anggota_PIKI.xlsx";
  triggerBlobDownload(blob, fallback, res.headers.get("content-disposition"));
}

export async function downloadImportErrorReport(previewToken: string): Promise<void> {
  const res = await authorizedFetch(`/anggotas/import/error-report/${previewToken}`, {
    method: "GET",
  });
  if (!res.ok) {
    throw new Error(await parseErrorResponse(res, "Gagal mengunduh laporan error."));
  }
  const blob = await res.blob();
  triggerBlobDownload(
    blob,
    `Laporan_Error_Import_${new Date().toISOString().slice(0, 10)}.xlsx`,
    res.headers.get("content-disposition"),
  );
}

export async function downloadBatchCredentials(batchId: string): Promise<void> {
  const res = await authorizedFetch(`/anggotas/import/batches/${batchId}/credentials`, {
    method: "GET",
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorResponse(res, "Gagal mengunduh berkas kredensial."),
    );
  }
  const blob = await res.blob();
  triggerBlobDownload(
    blob,
    `Kredensial_Anggota_Batch_${batchId.slice(0, 8)}.xlsx`,
    res.headers.get("content-disposition"),
  );
}

export function useValidateImportFile() {
  return useMutation({
    mutationFn: async (file: File): Promise<ImportPreviewData> => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await authorizedFetch("/anggotas/import/validate", {
        method: "POST",
        body: formData,
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(
          json?.message || json?.error || "Gagal memvalidasi berkas import.",
        );
      }
      return json.data as ImportPreviewData;
    },
  });
}

export function useExecuteImportBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      previewToken: string;
      activationMode: ActivationMode;
      skipInvalid: boolean;
      sendEmail: boolean;
    }) => {
      const res = await apiFetch<{
        success: boolean;
        message: string;
        data: {
          batchId: string;
          jobId: string;
          totalValid: number;
          skippedInvalid: number;
        };
      }>("/anggotas/import/execute", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["import-batches"] });
    },
  });
}

export function useImportBatchStatus(batchId: string | null) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["import-batches", "detail", batchId],
    enabled: Boolean(batchId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "COMPLETED" || status === "FAILED") {
        return false;
      }
      return 1200;
    },
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: ImportBatchItem }>(
        `/anggotas/import/batches/${batchId}`,
      );
      if (res.data.status === "COMPLETED") {
        queryClient.invalidateQueries({ queryKey: ["anggota"] });
        queryClient.invalidateQueries({ queryKey: ["registrasi"] });
        queryClient.invalidateQueries({ queryKey: ["akuns"] });
        queryClient.invalidateQueries({ queryKey: ["import-batches", "list"] });
        queryClient.invalidateQueries({ queryKey: ["satu-data"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      }
      return res.data;
    },
  });
}

export function useImportBatchHistory(
  params?: { currentPage?: number; pageSize?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["import-batches", "list", params],
    enabled: options?.enabled ?? true,
    retry: (failureCount, err) => {
      if (err instanceof ApiError && [401, 403, 404].includes(err.status)) {
        return false;
      }
      return failureCount < 2;
    },
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (params?.currentPage) qs.append("currentPage", String(params.currentPage));
      if (params?.pageSize) qs.append("pageSize", String(params.pageSize));
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return apiFetch<{
        success: boolean;
        data: ImportBatchItem[];
        pagination: {
          total: number;
          currentPage: number;
          pageSize: number;
          totalPages: number;
        };
      }>(`/anggotas/import/batches${suffix}`);
    },
  });
}

export function useCreateCmsAnggota() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCmsAnggotaPayload) => {
      const res = await apiFetch<{
        success: boolean;
        message: string;
        data: CreateCmsAnggotaResult;
      }>("/anggotas/cms-create", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["anggota"] });
      queryClient.invalidateQueries({ queryKey: ["registrasi"] });
      queryClient.invalidateQueries({ queryKey: ["akuns"] });
      queryClient.invalidateQueries({ queryKey: ["satu-data"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
