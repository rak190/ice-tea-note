"use client";

import { useEffect, useRef } from "react";
import { Check, X } from "@phosphor-icons/react";
import {
  FolderIcon,
  FolderIconBadge,
  SUBJECT_COLOR_OPTIONS,
  SUBJECT_ICON_OPTIONS,
} from "@/components/FolderIcon";

interface FolderIconPickerPopoverProps {
  folderName: string;
  icon: string;
  color: string;
  onChange: (patch: { icon?: string; color?: string }) => void;
  onClose: () => void;
}

export function FolderIconPickerPopover({
  folderName,
  icon,
  color,
  onChange,
  onClose,
}: FolderIconPickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Customize icon and color for ${folderName}`}
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xs rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-4 text-[var(--text-primary)] shadow-2xl backdrop-blur-md">
        {/* Header with Live Preview Badge */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <FolderIconBadge iconName={icon} color={color} size="md" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {folderName}
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)]">
                Customize 2D icon &amp; color
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close icon picker"
            className="rounded-lg p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={15} weight="duotone" />
          </button>
        </div>

        {/* Color Swatches */}
        <div className="mb-3.5">
          <div className="mb-1.5 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Color
          </div>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLOR_OPTIONS.map((swatch) => {
              const active = color.toLowerCase() === swatch.value.toLowerCase();
              return (
                <button
                  key={swatch.value}
                  type="button"
                  onClick={() => onChange({ color: swatch.value })}
                  title={swatch.label}
                  aria-label={swatch.label}
                  className={`flex h-6.5 w-6.5 items-center justify-center rounded-full text-white transition hover:scale-105 ${
                    active
                      ? "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-elevated)]"
                      : "opacity-85 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: swatch.value }}
                >
                  {active && <Check size={12} weight="bold" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 16 Curated 2D Duotone Icons */}
        <div>
          <div className="mb-1.5 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            2D Icon
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SUBJECT_ICON_OPTIONS.map((opt) => {
              const active = icon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => onChange({ icon: opt.id })}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border p-2 transition hover:bg-[var(--bg-hover)]"
                  style={
                    active
                      ? {
                          borderColor: `${color}66`,
                          backgroundColor: `${color}1e`,
                          color,
                        }
                      : {
                          borderColor: "var(--border-subtle)",
                          backgroundColor: "var(--bg-input)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <FolderIcon
                    iconName={opt.id}
                    size={18}
                    weight="duotone"
                    style={{ color: active ? color : undefined }}
                  />
                  <span className="w-full truncate text-center text-[9.5px] text-[var(--text-muted)]">
                    {opt.label.split(" /")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
