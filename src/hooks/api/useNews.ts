import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, authorizedFetch } from "@/lib/api";
import {
  NewsItem,
  NewsPagination,
  NewsScope,
  resolveNewsScope,
  unwrapNewsDetail,
  unwrapNewsList,
} from "@/lib/news";
import { useCurrentUser } from "@/hooks/useCurrentUser";

export function useNewsScope(): NewsScope | null {
  const { user, isReady } = useCurrentUser();
  return useMemo(() => (isReady ? resolveNewsScope(user) : null), [isReady, user]);
}

export interface NewsQueryParams {
  search?: string;
  currentPage?: number;
  pageSize?: number;
  kategori?: string;
  tag?: string;
  statusNewsUtama?: string;
  cabangUuid?: string;
  tingkat?: string;
  fixed?: string;
  sort?: "populer" | "terbaru";
}

export interface NewsWriteInput {
  judul: string;
  ringkasan?: string;
  konten: string;
  slug: string;
  url_thumbnail_img?: string | null;
  statusNewsUtama?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  published_at?: string | null;
  durasi_baca?: number;
  cabangUuid?: string | null;
  kategori?: string[];
  tags?: string[];
}

async function readError(res: Response) {
  const body = await res.json().catch(() => ({}));
  const flat = body?.errors?.fieldErrors
    ? Object.values(body.errors.fieldErrors).flat().join(", ")
    : "";
  throw new Error(body?.message || flat || body?.error || "Permintaan berita gagal");
}

async function newsFetchJson(
  endpoint: string,
  options: RequestInit & { skipAuth?: boolean } = {},
) {
  const res = await authorizedFetch(endpoint, options);
  if (!res.ok) await readError(res);
  return res.json();
}

async function fetchNews(params: NewsQueryParams | undefined, withAuth: boolean) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.currentPage) query.set("currentPage", String(params.currentPage));
  if (params?.pageSize) query.set("pageSize", String(params.pageSize));
  if (params?.kategori) query.set("kategori", params.kategori);
  if (params?.tag) query.set("tag", params.tag);
  if (params?.statusNewsUtama) query.set("statusNewsUtama", params.statusNewsUtama);
  if (params?.cabangUuid) query.set("cabangUuid", params.cabangUuid);
  if (params?.tingkat) query.set("tingkat", params.tingkat);
  if (params?.fixed) query.set("fixed", params.fixed);
  if (params?.sort) query.set("sort", params.sort);

  const json = await newsFetchJson(`/news-utama/?${query.toString()}`, {
    skipAuth: !withAuth,
    cache: "no-store",
  });
  return unwrapNewsList(json);
}

export function usePublicNews(params?: NewsQueryParams) {
  return useQuery({
    queryKey: ["news", "public", params],
    queryFn: () => fetchNews(params, false),
  });
}

export function useAdminNews(
  params?: NewsQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["news", "admin", params],
    enabled: options?.enabled ?? true,
    queryFn: () => fetchNews({ ...params, fixed: params?.fixed ?? "all" }, true),
  });
}

export function usePublicNewsBySlug(slug: string) {
  return useQuery({
    queryKey: ["news", "slug", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const json = await newsFetchJson(`/news-utama/slug/${slug}`, {
        skipAuth: true,
        cache: "no-store",
      });
      return unwrapNewsDetail(json);
    },
  });
}

export function useAdminNewsById(
  uuid: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["news", "admin", uuid],
    enabled: Boolean(uuid) && (options?.enabled ?? true),
    queryFn: async () => {
      const json = await newsFetchJson(`/news-utama/${uuid}`);
      return unwrapNewsDetail(json);
    },
  });
}

export function useNewsTaxonomy() {
  return useQuery({
    queryKey: ["news", "taxonomy"],
    queryFn: async () => {
      const [kategoriJson, tagJson] = await Promise.all([
        apiFetch<{ data?: { result?: { uuid: string; nama_kategori: string; slug: string }[] } }>(
          "/news-kategori/?pageSize=100",
          { skipAuth: true },
        ),
        apiFetch<{ data?: { result?: { uuid: string; nama_tag: string }[] } }>(
          "/news-tags/?pageSize=100",
          { skipAuth: true },
        ),
      ]);
      return {
        kategori: kategoriJson?.data?.result ?? [],
        tags: tagJson?.data?.result ?? [],
      };
    },
  });
}

export function useNewsCabangOptions(enabled: boolean) {
  return useQuery({
    queryKey: ["news", "cabang-options"],
    enabled,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const json = await newsFetchJson(
        `/cabang/?mode=dropdown&pageSize=500&currentPage=1`,
      );
      const items = (json?.data?.result ?? []) as {
        uuid: string;
        namaCabang: string;
        isCabang?: boolean;
        dpdId?: string | null;
        dpcId?: number | null;
        provinsi?: string;
        kabupatenKota?: string;
        wilayah?: string | null;
      }[];
      return items;
    },
  });
}

export function useCreateNews() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewsWriteInput) =>
      newsFetchJson("/news-utama/", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export function useUpdateNews(uuid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewsWriteInput) =>
      newsFetchJson(`/news-utama/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export function useArchiveNews() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) =>
      newsFetchJson(`/news-utama/${uuid}/archive`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export interface AdminNewsKategoriItem {
  uuid: string;
  nama_kategori: string;
  slug: string;
  deskripsi?: string | null;
  status_kategori: "ACTIVE" | "INACTIVE" | string;
  _count?: {
    news: number;
  };
}

export interface AdminNewsTagItem {
  uuid: string;
  nama_tag: string;
  jumlah_penggunaan?: number;
  status_tag: "ACTIVE" | "INACTIVE" | string;
  _count?: {
    news: number;
  };
}

export function useAdminNewsKategoriList(enabled = true) {
  return useQuery<AdminNewsKategoriItem[]>({
    queryKey: ["news", "taxonomy", "admin-kategori"],
    enabled,
    queryFn: async () => {
      const json = await newsFetchJson(`/news-kategori/?fixed=all&pageSize=200`);
      const rows = json?.data?.result ?? json?.result ?? [];
      return Array.isArray(rows) ? rows : [];
    },
  });
}

export function useAdminNewsTagList(enabled = true) {
  return useQuery<AdminNewsTagItem[]>({
    queryKey: ["news", "taxonomy", "admin-tag"],
    enabled,
    queryFn: async () => {
      const json = await newsFetchJson(`/news-tags/?fixed=all&pageSize=200`);
      const rows = json?.data?.result ?? json?.result ?? [];
      return Array.isArray(rows) ? rows : [];
    },
  });
}

export function useCreateNewsKategori() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      nama: string;
      slug: string;
      deskripsi?: string;
    }) => {
      const json = await newsFetchJson("/news-kategori/", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return (json?.data ?? json) as AdminNewsKategoriItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news", "taxonomy"] });
    },
  });
}

export function useUpdateNewsKategori() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: {
        nama?: string;
        slug?: string;
        deskripsi?: string;
        status_kategori?: "ACTIVE" | "INACTIVE";
      };
    }) => {
      const json = await newsFetchJson(`/news-kategori/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      return (json?.data ?? json) as AdminNewsKategoriItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export function useDeleteNewsKategori() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) =>
      newsFetchJson(`/news-kategori/${uuid}/delete`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export function useCreateNewsTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { nama_tag: string }) => {
      const json = await newsFetchJson("/news-tags/", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return (json?.data ?? json) as AdminNewsTagItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news", "taxonomy"] });
    },
  });
}

export function useUpdateNewsTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      values,
    }: {
      uuid: string;
      values: {
        nama_tag?: string;
        status_tag?: "ACTIVE" | "INACTIVE";
      };
    }) => {
      const json = await newsFetchJson(`/news-tags/${uuid}/update`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      return (json?.data ?? json) as AdminNewsTagItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export function useDeleteNewsTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) =>
      newsFetchJson(`/news-tags/${uuid}/delete`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["news"] });
    },
  });
}

export type { NewsItem, NewsPagination };
