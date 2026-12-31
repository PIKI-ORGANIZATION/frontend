import { Skeleton } from "@/components/ui/skeleton";
import {
  SkeletonGroup,
  shimmerDelay,
} from "@/components/ui/skeleton-presets";

export default function PublicAnggotaLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-dashboard-surface text-foreground">
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-card/95 backdrop-blur-sm dark:border-white/[0.06]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 md:h-16 md:px-10">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-lg" />
            <div className="space-y-1">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="hidden h-2.5 w-44 sm:block" />
            </div>
          </div>
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 md:px-10">
        <SkeletonGroup
          label="Memuat profil verifikasi anggota PIKI..."
          className="space-y-5 sm:space-y-6"
        >
          {/* Identity Card Skeleton */}
          <div className="flex flex-col gap-5 rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:flex-row sm:items-center sm:p-6">
            <Skeleton className="size-16 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-6 w-52 max-w-full" />
              <Skeleton className="h-4 w-40" style={shimmerDelay(1)} />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Skeleton className="h-10 w-24" style={shimmerDelay(1)} />
              <Skeleton className="h-10 w-20" style={shimmerDelay(2)} />
              <Skeleton className="h-10 w-24" style={shimmerDelay(3)} />
            </div>
          </div>

          {/* Main Grid Skeleton */}
          <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:p-6 lg:col-span-7 xl:col-span-8">
              <Skeleton className="h-5 w-40" />
              <Skeleton
                className="mt-2 h-4 w-72 max-w-full"
                style={shimmerDelay(1)}
              />
              <Skeleton
                className="mx-auto mt-6 aspect-[1.58/1] w-full max-w-[480px] rounded-2xl"
                style={shimmerDelay(2)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1 xl:col-span-4">
              <div className="space-y-3 rounded-2xl border border-black/[0.04] bg-card p-4 dark:border-transparent sm:p-6">
                <Skeleton className="h-5 w-44" />
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex justify-between gap-4 py-1">
                    <Skeleton className="h-4 w-28" style={shimmerDelay(i)} />
                    <Skeleton className="h-4 w-28" style={shimmerDelay(i + 1)} />
                  </div>
                ))}
              </div>
              <Skeleton
                className="h-24 w-full rounded-2xl"
                style={shimmerDelay(3)}
              />
            </div>
          </div>
        </SkeletonGroup>
      </main>
    </div>
  );
}
