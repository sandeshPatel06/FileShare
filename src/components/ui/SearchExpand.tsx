"use client";

import React, { useRef, useState } from "react";
import { Search, X } from "lucide-react";

interface SearchExpandProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function SearchExpand({
  value,
  onChange,
  placeholder = "Search files...",
  ariaLabel = "Search files",
  className = "",
}: SearchExpandProps) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = expanded || value.length > 0;

  const openSearch = () => {
    setExpanded(true);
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
        setExpanded(false);
        inputRef.current?.blur();
      }
    }
  };

  return (
    <div
      className={`glass-layer-1 relative flex items-center overflow-hidden rounded-xl border transition-[width,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "w-full min-h-12 sm:min-h-10 border-[var(--accent-primary)]/45 shadow-[0_0_0_3px_rgba(37,99,235,0.12)]"
          : "w-12 sm:w-10 min-h-12 sm:min-h-10 border-[var(--border-subtle)] hover:border-[var(--border-default)]"
      } ${className}`}
    >
      <button
        type="button"
        onClick={openSearch}
        aria-label={isOpen ? ariaLabel : `Open ${ariaLabel.toLowerCase()}`}
        aria-expanded={isOpen}
        className={`shrink-0 flex items-center justify-center min-h-12 min-w-12 sm:min-h-10 sm:min-w-10 text-[var(--text-muted)] transition-colors ${
          isOpen ? "cursor-default text-[var(--accent-text)]" : "cursor-pointer hover:text-[var(--text-primary)]"
        }`}
      >
        <Search className="w-4 h-4" />
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setExpanded(true)}
        onBlur={() => {
          if (!value.trim()) setExpanded(false);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        tabIndex={isOpen ? 0 : -1}
        className={`min-w-0 flex-1 bg-transparent pr-8 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition-opacity duration-200 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none w-0 p-0"
        }`}
      />

      {value && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2 flex items-center justify-center w-6 h-6 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
