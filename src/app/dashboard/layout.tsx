import { AppSidebar } from "@/components/dashboard/AppSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { AuthSessionGuard } from "@/components/providers/AuthSessionGuard";
import { SidebarProvider } from "@/components/ui/sidebar";
import { cookies } from "next/headers";
import { decodeToken } from "@/lib/utils";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const user = token ? decodeToken(token) : null;

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "18.5rem" } as React.CSSProperties}
      className="bg-white dark:bg-[#090a0b]"
    >
      <AuthSessionGuard />
      <AppSidebar user={user} />
      <div className="flex min-h-svh w-full min-w-0 flex-1 flex-col gap-3 bg-white p-3 dark:bg-[#090a0b] md:h-svh md:overflow-hidden md:pl-0">
        <DashboardHeader user={user} />
        <main
          data-lenis-prevent
          className="@container flex-1 min-w-0 overflow-y-auto rounded-2xl bg-dashboard-surface px-4 py-2 text-[15px] sm:px-4 md:px-8 lg:px-12 sm:py-3"
        >
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
