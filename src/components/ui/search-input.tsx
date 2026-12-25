"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  onClear?: () => void;
  wrapperClassName?: string;
  size?: "default" | "sm" | "lg";
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      className,
      wrapperClassName,
      placeholder = "Cari...",
      value,
      onChange,
      onClear,
      size = "default",
      disabled,
      ...props
    },
    ref,
  ) => {
    const isSm = size === "sm";
    const isLg = size === "lg";

    const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (onClear) {
        onClear();
      } else if (onChange) {
        const syntheticEvent = {
          target: { value: "" },
          currentTarget: { value: "" },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(syntheticEvent);
      }
    };

    return (
      <div
        className={cn(
          "group relative flex w-full items-center rounded-xl border border-transparent bg-dashboard-surface transition-colors dark:border-transparent dark:bg-dashboard-surface",
          "focus-within:border-primary/40 focus-within:bg-card dark:focus-within:border-primary/50 dark:focus-within:bg-card",
          disabled && "pointer-events-none opacity-50",
          isSm && "h-9 px-3 text-xs",
          isLg && "h-11 px-4 text-base",
          !isSm && !isLg && "h-10 px-3.5 text-[13.5px]",
          wrapperClassName,
        )}
      >
        <Search
          className={cn(
            "pointer-events-none shrink-0 select-none text-muted-foreground",
            isSm ? "mr-2 size-3.5" : "mr-2.5 size-4",
          )}
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 bg-transparent leading-normal text-foreground outline-none placeholder:text-muted-foreground/75",
            isSm ? "text-xs" : "text-[13.5px]",
            className,
          )}
          {...props}
        />
        {Boolean(value) && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Hapus pencarian"
            title="Hapus pencarian"
            className="shrink-0 cursor-pointer rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className={cn(isSm ? "size-3" : "size-3.5")} />
          </button>
        )}
      </div>
    );
  },
);

SearchInput.displayName = "SearchInput";

