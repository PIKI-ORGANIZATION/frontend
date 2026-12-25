"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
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
  useSidebar,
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
  const { state, setOpen } = useSidebar();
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
          className="absolute -left-3.5 top-2 h-7 w-1.5 rounded-r-full bg-primary transition-opacity duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0"
        />
      )}

      {/* Parent Menu Trigger */}
      <SidebarMenuButton
        type="button"
        tooltip={item.title}
        onClick={() => {
          if (state === "collapsed") {
            setOpen(true);
            setManualOpen(true);
          } else {
            setManualOpen(!isOpen);
          }
        }}
        isActive={isChildActive}
        className={cn(
          "h-11 px-3 rounded-xl text-[15px] group/collapsible cursor-pointer select-none",
          "data-[active=true]:bg-transparent data-[active=true]:hover:bg-card/80 dark:data-[active=true]:hover:bg-accent/50",
          "group-data-[collapsible=icon]:data-[active=true]:bg-primary/10",
          isChildActive
            ? "text-foreground font-semibold"
            : "font-normal text-muted-foreground hover:bg-card/80 hover:text-foreground dark:hover:bg-accent/50",
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 transition-[gap] duration-[420ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:gap-0">
          <Icon
            className={cn(
              "size-[19px]! shrink-0 transition-colors",
              isChildActive
                ? "text-primary"
                : "text-muted-foreground/85 group-hover/collapsible:text-foreground",
            )}
          />
          <span className="truncate whitespace-nowrap transition-[opacity,max-width] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] max-w-[200px] opacity-100 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0">
            {item.title}
          </span>
        </div>

        {item.badge && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary text-primary-foreground mr-1 transition-[opacity,max-width,padding,margin] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] overflow-hidden group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:mr-0 group-data-[collapsible=icon]:opacity-0">
            {item.badge}
          </span>
        )}

        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center justify-center overflow-hidden w-4 opacity-100 transition-[width,opacity] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0"
        >
          <ChevronRight
            className={cn(
              "size-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]",
              isOpen
                ? "rotate-90 text-foreground"
                : "text-muted-foreground/80",
            )}
          />
        </span>
      </SidebarMenuButton>

      {/* Submenu with CSS Grid Accordion Transition */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:grid-rows-[0fr] group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:pointer-events-none",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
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
          className="absolute -left-3.5 top-1/2 -translate-y-1/2 h-7 w-1.5 rounded-r-full bg-primary transition-opacity duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0"
        />
      )}

      <SidebarMenuButton
        render={
          isUnderDev ? (
            <button type="button" onClick={handleUnderDevClick} />
          ) : (
            <Link
              href={item.url!}
              aria-current={isActive ? "page" : undefined}
            />
          )
        }
        tooltip={item.title}
        isActive={isActive}
        className={cn(
          "h-10 px-3 rounded-xl text-[14.5px] cursor-pointer group/nav",
          "data-[active=true]:bg-transparent data-[active=true]:hover:bg-card/80 dark:data-[active=true]:hover:bg-accent/50",
          "group-data-[collapsible=icon]:data-[active=true]:bg-primary/10",
          isActive
            ? "text-foreground font-semibold"
            : "font-normal text-muted-foreground hover:bg-card/80 hover:text-foreground dark:hover:bg-accent/50",
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 transition-[gap] duration-[420ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:gap-0">
          <Icon
            className={cn(
              "size-[19px]! shrink-0 transition-colors",
              isActive
                ? "text-primary"
                : "text-muted-foreground/85 group-hover/nav:text-foreground",
            )}
          />
          <span className="truncate whitespace-nowrap transition-[opacity,max-width] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] max-w-[200px] opacity-100 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0">
            {item.title}
          </span>
        </div>

        {item.badge && (
          <span
            className={cn(
              "ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full transition-[opacity,max-width,padding,margin] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] overflow-hidden group-data-[collapsible=icon]:ml-0 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:opacity-0",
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
      {/* 1. Header: Cross-fade Lottie Welcome (expanded) <-> PIKI Emblem (collapsed) */}
      <SidebarHeader className="h-[72px] px-5 py-3 flex items-center justify-center shrink-0 transition-[padding] duration-[480ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:px-2">
        <Link
          href="/dashboard"
          className="relative flex h-10 w-full items-center justify-center overflow-hidden"
          title="Beranda Dashboard PIKI"
        >
          <div className="h-10 w-40 transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none opacity-100 scale-100 group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:scale-75">
            <LottiePlayer
              animationPath="/footage/lottie/welcome.json"
              loop={true}
              autoplay={true}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none opacity-0 scale-75 group-data-[collapsible=icon]:opacity-100 group-data-[collapsible=icon]:scale-100">
            <Image
              src="/logo1.png"
              alt="Logo PIKI"
              width={32}
              height={32}
              className="size-8 rounded-lg object-contain"
              priority
            />
          </div>
        </Link>
      </SidebarHeader>

      {/* 2. Content: Clean Grouped Navigation */}
      <SidebarContent
        data-lenis-prevent
        data-lenis-prevent-wheel
        data-lenis-prevent-touch
        className="px-3.5 pb-5 pt-1 space-y-4 overscroll-contain transition-[padding,gap] duration-[480ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:space-y-2.5"
      >
        {navGroups.map((group, groupIdx) => (
          <SidebarGroup key={group.heading} className="p-0">
            {groupIdx > 0 ? (
              <div
                aria-hidden="true"
                className="mx-auto mb-0 h-0 w-6 rounded-full bg-border/70 opacity-0 transition-[height,margin,opacity] duration-[380ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[collapsible=icon]:mb-2.5 group-data-[collapsible=icon]:h-px group-data-[collapsible=icon]:opacity-100"
              />
            ) : null}
            <SidebarGroupLabel className="h-6 px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75 whitespace-nowrap">
              {group.heading}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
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
