"use client";

import React, { useRef, useState } from "react";
import { Search, X } from "lucide-react";

interface SearchExpandProps {
  value: string;
  onChange: (value: string) => void;
  onExpandedChange?: (expanded: boolean) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function SearchExpand({
  value,
  onChange,
  onExpandedChange,
  placeholder = "Search files...",
  ariaLabel = "Search files",
  className = "",
}: SearchExpandProps) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = expanded || value.length > 0;

  const setOpenState = (next: boolean) => {
    setExpanded(next);
    onExpandedChange?.(next);
  };

  const openSearch = () => {
    setOpenState(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleClear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (value) {
        onChange("");
      } else {
        setOpenState(false);
        inputRef.current?.blur();
      }
    }
  };

  return (
    <div
      className={`glass-layer-1 relative flex items-center overflow-hidden rounded-xl border transition-[width,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "w-full min-h-11 sm:min-h-9 border-[var(--accent-primary)] shadow-[0_0_0_2px_var(--badge-border)]"
          : "w-11 sm:w-9 min-h-11 sm:min-h-9 border-[var(--border-color)] hover:border-[var(--border-strong)]"
      } ${className}`}
    >
      <button
        type="button"
        onClick={openSearch}
        aria-label={isOpen ? ariaLabel : `Open ${ariaLabel.toLowerCase()}`}
        aria-expanded={isOpen}
        className={`shrink-0 flex items-center justify-center min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 text-[var(--text-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
          isOpen ? "cursor-default text-[var(--accent-text)]" : "cursor-pointer hover:text-[var(--text-main)]"
        }`}
      >
        <Search className="w-4 h-4" />
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpenState(true)}
        onBlur={() => {
          if (!value.trim()) setOpenState(false);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        tabIndex={isOpen ? 0 : -1}
        className={`min-w-0 flex-1 bg-transparent pr-11 sm:pr-9 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none transition-opacity duration-200 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none w-0 p-0"
        }`}
      />

      {value && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-0 flex items-center justify-center min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
