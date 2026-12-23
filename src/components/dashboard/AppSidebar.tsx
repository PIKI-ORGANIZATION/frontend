"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarRail,
} from "@/components/ui/sidebar";
import { cn, UserPayload } from "@/lib/utils";
import { LottiePlayer } from "@/components/ui/lottie-player";
import {
  getVisibleNavGroups,
  isRouteActive,
  isSubItemActive,
  type NavItemData,
} from "./dashboard-nav.config";

export type {
  NavSubItem,
  NavItemData,
  NavGroupData,
} from "./dashboard-nav.config";

// Component: Collapsible Menu Item with Nested Submenus
interface NavCollapsibleItemProps {
  item: NavItemData;
  pathname: string;
}

function NavCollapsibleItem({ item, pathname }: NavCollapsibleItemProps) {
  const allSubUrls = useMemo(
    () =>
      item.items
        ?.map((sub) => sub.url)
        .filter((url): url is string => Boolean(url)) || [],
    [item.items],
  );

  const isChildActive = useMemo(
    () =>
      item.items?.some(
        (sub) => sub.url && isSubItemActive(sub.url, pathname, allSubUrls),
      ) || false,
    [item.items, pathname, allSubUrls],
  );

  // Track manual user toggle. When child route changes, reset manual override to auto-expand.
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const [prevChildActive, setPrevChildActive] = useState(isChildActive);

  if (prevChildActive !== isChildActive) {
    setPrevChildActive(isChildActive);
    setManualOpen(null);
  }

  const isOpen = manualOpen !== null ? manualOpen : isChildActive;
  const Icon = item.icon;

  const handleUnderDevClick = (title: string) => {
    toast.info(`Modul ${title} sedang dalam tahap pengembangan`, {
      description:
        "Fitur ini akan segera tersedia pada pembaruan sistem berikutnya.",
    });
  };

  return (
    <SidebarMenuItem className="relative">
      {isChildActive && (
        <span
          aria-hidden="true"
          className="absolute -left-3.5 top-2 h-7 w-1.5 rounded-r-full bg-primary group-data-[collapsible=icon]:hidden"
        />
      )}

      {/* Parent Menu Trigger */}
      <SidebarMenuButton
        type="button"
        tooltip={item.title}
        onClick={() => setManualOpen(!isOpen)}
        isActive={isChildActive}
        className={cn(
          "h-11 px-3 rounded-xl text-[15px] transition-colors group/collapsible cursor-pointer select-none",
          "data-[active=true]:bg-transparent data-[active=true]:hover:bg-card/80 dark:data-[active=true]:hover:bg-accent/50",
          "group-data-[collapsible=icon]:data-[active=true]:bg-primary/10",
          isChildActive
            ? "text-foreground font-semibold"
            : "font-normal text-muted-foreground hover:bg-card/80 hover:text-foreground dark:hover:bg-accent/50",
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Icon
            className={cn(
              "h-5 w-5 shrink-0 transition-colors",
              isChildActive
                ? "text-primary"
                : "text-muted-foreground/85 group-hover/collapsible:text-foreground",
            )}
          />
          <span className="truncate group-data-[collapsible=icon]:hidden">
            {item.title}
          </span>
        </div>

        {item.badge && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary text-primary-foreground mr-1 group-data-[collapsible=icon]:hidden">
            {item.badge}
          </span>
        )}

        <ChevronRight
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden",
            isOpen
              ? "rotate-90 text-foreground"
              : "text-muted-foreground/80",
          )}
        />
      </SidebarMenuButton>

      {/* Submenu with CSS Grid Accordion Transition */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-in-out group-data-[collapsible=icon]:hidden",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <SidebarMenuSub className="my-1 border-l border-border/80 ml-4.5 pl-3 space-y-0.5">
            {item.items?.map((subItem) => {
              const isSubActive = subItem.url
                ? isSubItemActive(subItem.url, pathname, allSubUrls)
                : false;
              const SubIcon = subItem.icon;
              const isUnderDev = subItem.isUnderDevelopment || !subItem.url;

              return (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton
                    render={
                      isUnderDev ? (
                        <button
                          type="button"
                          onClick={() => handleUnderDevClick(subItem.title)}
                        />
                      ) : (
                        <Link href={subItem.url!} />
                      )
                    }
                    isActive={isSubActive}
                    className={cn(
                      "min-h-9 h-auto py-2 px-3 text-sm rounded-lg transition-colors group/sub cursor-pointer",
                      "[&>span:last-child]:overflow-visible [&>span:last-child]:truncate-none [&>span:last-child]:whitespace-normal",
                      isSubActive
                        ? "bg-primary/10 text-primary font-medium data-[active=true]:bg-primary/10 data-[active=true]:text-primary"
                        : "font-normal text-muted-foreground hover:bg-card/80 hover:text-foreground dark:hover:bg-accent/50",
                    )}
                  >
                    {SubIcon && (
                      <SubIcon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors mt-0.5",
                          isSubActive
                            ? "text-primary"
                            : "text-muted-foreground/80 group-hover/sub:text-foreground",
                        )}
                      />
                    )}
                    <span className="whitespace-normal leading-snug break-words flex-1 text-left">
                      {subItem.title}
                    </span>
                    {subItem.badge && (
                      <span
                        className={cn(
                          "ml-auto shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full",
                          isSubActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {subItem.badge}
                      </span>
                    )}
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </div>
      </div>
    </SidebarMenuItem>
  );
}

// Component: Standalone Single Item (No Submenus)
function NavSingleItem({
  item,
  pathname,
}: {
  item: NavItemData;
  pathname: string;
}) {
  const isUnderDev = item.isUnderDevelopment || !item.url;
  const isActive = item.url ? isRouteActive(item.url, pathname) : false;
  const Icon = item.icon;

  const handleUnderDevClick = () => {
    toast.info(`Modul ${item.title} sedang dalam tahap pengembangan`, {
      description:
        "Fitur ini akan segera tersedia pada pembaruan sistem berikutnya.",
    });
  };

  return (
    <SidebarMenuItem className="relative">
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute -left-3.5 top-1/2 -translate-y-1/2 h-7 w-1.5 rounded-r-full bg-primary group-data-[collapsible=icon]:hidden"
        />
      )}

      <SidebarMenuButton
        render={
          isUnderDev ? (
            <button type="button" onClick={handleUnderDevClick} />
          ) : (
            <Link href={item.url!} />
          )
        }
        tooltip={item.title}
        isActive={isActive}
        className={cn(
          "h-11 px-3 rounded-xl text-[15px] transition-colors cursor-pointer group/nav",
          "data-[active=true]:bg-transparent data-[active=true]:hover:bg-card/80 dark:data-[active=true]:hover:bg-accent/50",
          "group-data-[collapsible=icon]:data-[active=true]:bg-primary/10",
          isActive
            ? "text-foreground font-semibold"
            : "font-normal text-muted-foreground hover:bg-card/80 hover:text-foreground dark:hover:bg-accent/50",
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Icon
            className={cn(
              "h-5 w-5 shrink-0 transition-colors",
              isActive
                ? "text-primary"
                : "text-muted-foreground/85 group-hover/nav:text-foreground",
            )}
          />
          <span className="truncate group-data-[collapsible=icon]:hidden">
            {item.title}
          </span>
        </div>

        {item.badge && (
          <span
            className={cn(
              "ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full group-data-[collapsible=icon]:hidden",
              isActive
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {item.badge}
          </span>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar({ user }: { user?: UserPayload | null }) {
  const pathname = usePathname();
  const navGroups = useMemo(() => getVisibleNavGroups(user), [user]);

  return (
    <Sidebar variant="floating" collapsible="icon" className="font-sans">
      {/* 1. Header: Clean PIKI Branding with Lottie Welcome Animation */}
      <SidebarHeader className="h-[72px] px-5 py-3 flex items-center justify-center shrink-0">
        <Link
          href="/dashboard"
          className="flex items-center justify-center w-full overflow-hidden"
          title="Beranda Dashboard PIKI"
        >
          <div className="h-10 w-40 group-data-[collapsible=icon]:h-7 group-data-[collapsible=icon]:w-8 transition-all">
            <LottiePlayer
              animationPath="/footage/lottie/welcome.json"
              loop={true}
              autoplay={true}
              className="w-full h-full object-contain"
            />
          </div>
        </Link>
      </SidebarHeader>

      {/* 2. Content: Clean Grouped Navigation */}
      <SidebarContent className="px-3.5 pb-5 pt-2 space-y-5">
        {navGroups.map((group) => (
          <SidebarGroup key={group.heading} className="p-0">
            <SidebarGroupLabel className="h-7 px-3 mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 group-data-[collapsible=icon]:hidden">
              {group.heading}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {group.items.map((item) => {
                  if (item.items && item.items.length > 0) {
                    return (
                      <NavCollapsibleItem
                        key={item.id}
                        item={item}
                        pathname={pathname}
                      />
                    );
                  }

                  return (
                    <NavSingleItem
                      key={item.id}
                      item={item}
                      pathname={pathname}
                    />
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
