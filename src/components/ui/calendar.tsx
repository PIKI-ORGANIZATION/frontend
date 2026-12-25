"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import {
  DayPicker,
  type DropdownNavProps,
  type DropdownProps,
} from "react-day-picker";
import { id as localeId } from "date-fns/locale";

import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  locale = localeId,
  components: userComponents,
  ...props
}: CalendarProps) {
  const defaultClassNames = {
    months: "relative flex flex-col sm:flex-row gap-4",
    month: "w-full space-y-2.5",
    month_caption:
      "relative mx-9 flex h-9 items-center justify-center z-20",
    caption_label: "text-[14px] font-semibold tracking-tight text-foreground",
    nav: "absolute inset-x-0 top-0 flex h-9 items-center justify-between z-10 pointer-events-none",
    button_previous:
      "pointer-events-auto inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-dashboard-surface hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-35",
    button_next:
      "pointer-events-auto inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-dashboard-surface hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-35",
    weekdays: "grid grid-cols-7",
    weekday:
      "flex h-8 w-9 items-center justify-center text-[11.5px] font-medium text-muted-foreground/75",
    week: "mt-1 grid grid-cols-7",
    day_button:
      "relative flex size-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl p-0 font-mono text-[13px] tabular-nums text-foreground transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 hover:bg-dashboard-surface hover:text-foreground group-data-[selected]:bg-primary group-data-[selected]:font-semibold group-data-[selected]:text-primary-foreground group-data-[selected]:hover:bg-primary group-data-[disabled]:pointer-events-none group-data-[disabled]:text-foreground/25 group-data-[disabled]:line-through group-data-[outside]:text-muted-foreground/40 group-data-[outside]:group-data-[selected]:text-primary-foreground group-[.range-start:not(.range-end)]:rounded-e-none group-[.range-end:not(.range-start)]:rounded-s-none group-[.range-middle]:rounded-none group-data-[selected]:group-[.range-middle]:bg-accent group-data-[selected]:group-[.range-middle]:text-foreground",
    day: "group flex size-9 items-center justify-center p-0 text-sm",
    range_start: "range-start",
    range_end: "range-end",
    range_middle: "range-middle",
    today:
      "*:after:pointer-events-none *:after:absolute *:after:bottom-1 *:after:start-1/2 *:after:z-10 *:after:size-[3.5px] *:after:-translate-x-1/2 *:after:rounded-full *:after:bg-primary [&[data-selected]:not(.range-middle)>*]:after:bg-primary-foreground [&[data-disabled]>*]:after:bg-foreground/30",
    outside:
      "text-muted-foreground/40 data-selected:bg-accent/50 data-selected:text-muted-foreground",
    hidden: "invisible",
    week_number:
      "flex size-9 items-center justify-center p-0 font-mono text-xs font-medium text-muted-foreground/75",
  };

  const mergedClassNames: typeof defaultClassNames = Object.keys(
    defaultClassNames,
  ).reduce(
    (acc, key) => ({
      ...acc,
      [key]: classNames?.[key as keyof typeof classNames]
        ? cn(
            defaultClassNames[key as keyof typeof defaultClassNames],
            classNames[key as keyof typeof classNames],
          )
        : defaultClassNames[key as keyof typeof defaultClassNames],
    }),
    {} as typeof defaultClassNames,
  );

  const defaultComponents = {
    Chevron: (
      props: React.ComponentProps<"svg"> & { orientation?: string },
    ) => {
      if (props.orientation === "left") {
        return (
          <ChevronLeft
            size={16}
            strokeWidth={2}
            {...props}
            aria-hidden="true"
          />
        );
      }
      return (
        <ChevronRight size={16} strokeWidth={2} {...props} aria-hidden="true" />
      );
    },
    DropdownNav: (navProps: DropdownNavProps) => (
      <div className="flex w-full items-center justify-center gap-2 [&>span]:text-[13.5px] [&>span]:font-semibold [&>span]:tracking-tight [&>span]:text-foreground">
        {navProps.children}
      </div>
    ),
    YearsDropdown: (dropProps: DropdownProps) => (
      <Select
        modal={false}
        value={String(dropProps.value)}
        onValueChange={(value) => {
          if (dropProps.onChange) {
            const syntheticEvent = {
              target: { value: String(value) },
            } as React.ChangeEvent<HTMLSelectElement>;
            dropProps.onChange(syntheticEvent);
          }
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Pilih tahun"
          className="h-8 w-fit gap-1.5 rounded-xl border-transparent bg-dashboard-surface px-2.5 font-mono text-[13px] font-medium tabular-nums text-foreground hover:bg-muted/70 dark:border-transparent dark:bg-dashboard-surface dark:hover:bg-muted/70"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          align="center"
          className="max-h-[240px] min-w-[92px]"
        >
          {dropProps.options?.map((option) => (
            <SelectItem
              key={option.value}
              value={String(option.value)}
              disabled={option.disabled}
              className="font-mono text-[13px] tabular-nums"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ),
  };

  const mergedComponents = {
    ...defaultComponents,
    ...userComponents,
  };

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      locale={locale}
      className={cn("w-fit select-none p-2.5", className)}
      classNames={mergedClassNames}
      components={mergedComponents}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
