"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  BookOpenText,
  CaretDown,
  Check,
  Palette,
  Sliders,
  Sparkle,
  TextT,
  X,
} from "@phosphor-icons/react";
import type {
  AccentId,
  AppSettings,
  ContentWidthMode,
  ThemeId,
} from "@/types";
import {
  ACCENT_COLORS,
  CODE_FONTS,
  DEFAULT_SETTINGS,
  KHMER_BODY_FONTS,
  KHMER_HEADING_FONTS,
  LATIN_FONTS,
  PAGE_WIDTH_OPTIONS,
  STUDIO_THEMES,
  type FontOption,
} from "@/lib/typography";

interface AppearancePanelProps {
  isOpen: boolean;
  settings: AppSettings;
  onUpdateSettings: (updates: Partial<Omit<AppSettings, "id">>) => void;
  onResetSettings: () => void;
  onLoadDemoNotes: () => Promise<void>;
  onClose: () => void;
}

type DropdownKey = "khmerBody" | "khmerHeading" | "latin" | "code" | null;

export function AppearancePanel({
  isOpen,
  settings,
  onUpdateSettings,
  onResetSettings,
  onLoadDemoNotes,
  onClose,
}: AppearancePanelProps) {
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [demoLoaded, setDemoLoaded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (openDropdown) {
          setOpenDropdown(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, openDropdown, onClose]);

  const isDefault =
    settings.theme === DEFAULT_SETTINGS.theme &&
    settings.accentColor === DEFAULT_SETTINGS.accentColor &&
    settings.latinFont === DEFAULT_SETTINGS.latinFont &&
    settings.khmerFont === DEFAULT_SETTINGS.khmerFont &&
    settings.khmerHeadingFont === DEFAULT_SETTINGS.khmerHeadingFont &&
    settings.codeFont === DEFAULT_SETTINGS.codeFont &&
    settings.fontSize === DEFAULT_SETTINGS.fontSize &&
    settings.lineHeight === DEFAULT_SETTINGS.lineHeight &&
    settings.contentWidth === DEFAULT_SETTINGS.contentWidth;

  return (
    <>
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] xl:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Appearance & Typography"
        aria-hidden={!isOpen}
        className={`no-print fixed inset-y-0 right-0 z-40 flex flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/96 text-[var(--text-primary)] shadow-2xl backdrop-blur-md transition-all duration-200 ease-out xl:static xl:z-auto xl:shadow-none ${
          isOpen
            ? "w-[360px] max-w-[92vw] translate-x-0"
            : "w-0 translate-x-full overflow-hidden border-l-0 xl:w-0 xl:translate-x-0"
        }`}
      >
        {/* Panel Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2">
            <Palette
              size={18}
              weight="duotone"
              style={{ color: "var(--accent-primary)" }}
            />
            <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Appearance &amp; Typography
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Appearance & Typography panel"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} weight="duotone" />
          </button>
        </div>

        {/* Pinned Live Bilingual Preview Card */}
        <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              <Sparkle
                size={13}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              Live Bilingual Preview
            </span>
            <span className="rounded-md bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {settings.fontSize}px • {settings.lineHeight.toFixed(2)}
            </span>
          </div>

          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5 shadow-xs">
            <h3
              className="note-heading-typography py-0.5 font-bold text-[var(--text-primary)]"
              style={{
                fontSize: "clamp(14px, calc(var(--note-font-size) * 0.98), 19px)",
              }}
            >
              Red Herring (បង្វែរប្រធានបទដោយចេតនា)
            </h3>
            <p
              className="mt-1.5 text-[var(--text-secondary)]"
              style={{
                fontFamily: "var(--font-note-body)",
                fontSize: "clamp(12.5px, calc(var(--note-font-size) * 0.84), 16.5px)",
                lineHeight: "var(--note-line-height)",
              }}
            >
              ការលើកប្រធានបទថ្មីមួយដែលមិនសូវពាក់ព័ន្ធ
              ដើម្បីបង្វែរចំណាប់អារម្មណ៍ចេញពីបញ្ហាដើម។ Subscripts (្ក, ្រ, ុ, ៉)
              render cleanly alongside English terms.
            </p>
            <div
              className="note-code-typography mt-2 truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px]"
              style={{ color: "var(--accent-primary)" }}
            >
              {"const isValid = (x) => x !== null; // ផ្ទៀងផ្ទាត់"}
            </div>
          </div>
        </div>

        {/* Scrollable Studio Controls */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Section 1: Dual-Script Font Selectors */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <TextT
                size={15}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span>Dual-Script Font Pairing</span>
            </div>

            <div className="space-y-2.5">
              <FontDropdown
                id="font-select-khmer-body"
                label="Khmer Body Font"
                value={settings.khmerFont}
                options={KHMER_BODY_FONTS}
                isOpen={openDropdown === "khmerBody"}
                onToggle={() =>
                  setOpenDropdown((prev) =>
                    prev === "khmerBody" ? null : "khmerBody"
                  )
                }
                onClose={() => setOpenDropdown(null)}
                onChange={(khmerFont) => onUpdateSettings({ khmerFont })}
              />

              <FontDropdown
                id="font-select-khmer-heading"
                label="Khmer Heading Font"
                value={settings.khmerHeadingFont}
                options={KHMER_HEADING_FONTS}
                isOpen={openDropdown === "khmerHeading"}
                onToggle={() =>
                  setOpenDropdown((prev) =>
                    prev === "khmerHeading" ? null : "khmerHeading"
                  )
                }
                onClose={() => setOpenDropdown(null)}
                onChange={(khmerHeadingFont) =>
                  onUpdateSettings({ khmerHeadingFont })
                }
              />

              <FontDropdown
                id="font-select-latin"
                label="English / Latin Font"
                value={settings.latinFont}
                options={LATIN_FONTS}
                isOpen={openDropdown === "latin"}
                onToggle={() =>
                  setOpenDropdown((prev) => (prev === "latin" ? null : "latin"))
                }
                onClose={() => setOpenDropdown(null)}
                onChange={(latinFont) => onUpdateSettings({ latinFont })}
              />

              <FontDropdown
                id="font-select-code"
                label="Code Font"
                value={settings.codeFont}
                options={CODE_FONTS}
                isOpen={openDropdown === "code"}
                onToggle={() =>
                  setOpenDropdown((prev) => (prev === "code" ? null : "code"))
                }
                onClose={() => setOpenDropdown(null)}
                onChange={(codeFont) => onUpdateSettings({ codeFont })}
              />
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Section 2: Reading Comfort Controls */}
          <section className="space-y-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Sliders
                size={15}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span>Reading Comfort</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="note-font-size-slider"
                  className="font-medium text-[var(--text-secondary)]"
                >
                  Font Size
                </label>
                <span className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {settings.fontSize}px
                </span>
              </div>
              <input
                id="note-font-size-slider"
                type="range"
                min={14}
                max={22}
                step={1}
                value={settings.fontSize}
                onChange={(e) =>
                  onUpdateSettings({ fontSize: Number(e.target.value) })
                }
                className="studio-slider h-1.5 w-full rounded-lg bg-[var(--bg-surface)]"
              />
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>14px</span>
                <span>18px</span>
                <span>22px</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="note-line-height-slider"
                  className="font-medium text-[var(--text-secondary)]"
                >
                  Line Height
                </label>
                <span className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {settings.lineHeight.toFixed(2)}
                </span>
              </div>
              <input
                id="note-line-height-slider"
                type="range"
                min={1.5}
                max={2.3}
                step={0.05}
                value={settings.lineHeight}
                onChange={(e) =>
                  onUpdateSettings({
                    lineHeight: Math.round(Number(e.target.value) * 100) / 100,
                  })
                }
                className="studio-slider h-1.5 w-full rounded-lg bg-[var(--bg-surface)]"
              />
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>1.50 (Compact)</span>
                <span>1.85 (Khmer Ideal)</span>
                <span>2.30</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Page Width
              </span>
              <div
                role="radiogroup"
                aria-label="Page Width"
                className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1"
              >
                {PAGE_WIDTH_OPTIONS.map((option) => {
                  const active = settings.contentWidth === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      title={option.label}
                      onClick={() =>
                        onUpdateSettings({
                          contentWidth: option.id as ContentWidthMode,
                        })
                      }
                      className={`rounded-lg px-1.5 py-1.5 text-center text-[11px] font-medium transition ${
                        active
                          ? "text-white shadow-xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      }`}
                      style={
                        active
                          ? { backgroundColor: "var(--accent-primary)" }
                          : undefined
                      }
                    >
                      <span className="block leading-tight">
                        {option.shortLabel}
                      </span>
                      <span
                        className={`block text-[9.5px] ${
                          active ? "text-white/80" : "text-[var(--text-muted)]"
                        }`}
                      >
                        {option.id === "full" ? "100%" : option.cssMaxWidth}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Section 3: Theme Studio */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Palette
                  size={15}
                  weight="duotone"
                  style={{ color: "var(--accent-primary)" }}
                />
                <span>Theme Studio</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {STUDIO_THEMES.find((t) => t.id === settings.theme)?.name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {STUDIO_THEMES.map((theme) => {
                const selected = settings.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ theme: theme.id as ThemeId })
                    }
                    aria-pressed={selected}
                    className="group flex flex-col overflow-hidden rounded-xl border text-left transition"
                    style={{
                      borderColor: selected
                        ? "var(--accent-primary)"
                        : "var(--border-subtle)",
                      boxShadow: selected
                        ? "0 0 0 1px var(--accent-primary)"
                        : undefined,
                      backgroundColor: "var(--bg-surface)",
                    }}
                  >
                    <div
                      className="flex h-13 w-full border-b"
                      style={{
                        backgroundColor: theme.bgCanvas,
                        borderColor: theme.isDark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(15,23,42,0.08)",
                      }}
                    >
                      <div
                        className="flex w-8 flex-col gap-1 border-r p-1.5"
                        style={{
                          backgroundColor: theme.bgSidebar,
                          borderColor: theme.isDark
                            ? "rgba(255,255,255,0.07)"
                            : "rgba(15,23,42,0.08)",
                        }}
                      >
                        <span
                          className="h-1.5 w-4 rounded-full"
                          style={{ backgroundColor: "var(--accent-primary)" }}
                        />
                        <span
                          className="h-1 w-5 rounded-full opacity-50"
                          style={{ backgroundColor: theme.textMuted }}
                        />
                        <span
                          className="h-1 w-3.5 rounded-full opacity-40"
                          style={{ backgroundColor: theme.textMuted }}
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-2">
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[11px] font-bold leading-none"
                            style={{ color: theme.textPrimary }}
                          >
                            Aa កខ
                          </span>
                          <span
                            className="h-2.5 w-5 rounded-sm"
                            style={{ backgroundColor: theme.bgSurface }}
                          />
                        </div>
                        <div className="space-y-1">
                          <div
                            className="h-1.5 w-4/5 rounded-full opacity-75"
                            style={{ backgroundColor: theme.textPrimary }}
                          />
                          <div
                            className="h-1.5 w-3/5 rounded-full opacity-55"
                            style={{ backgroundColor: theme.textMuted }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-between px-2.5 py-1.5">
                      <span className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                        {theme.name}
                      </span>
                      {selected && (
                        <Check
                          size={14}
                          weight="bold"
                          className="shrink-0"
                          style={{ color: "var(--accent-primary)" }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[var(--border-subtle)]" />

          {/* Section 4: Accent Color Swatches */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Accent Color
              </span>
              <span className="text-[11px] capitalize text-[var(--text-muted)]">
                {settings.accentColor}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ACCENT_COLORS.map((accent) => {
                const selected = settings.accentColor === accent.id;
                return (
                  <button
                    key={accent.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ accentColor: accent.id as AccentId })
                    }
                    aria-pressed={selected}
                    className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: selected
                        ? accent.hex
                        : "var(--border-subtle)",
                      backgroundColor: selected
                        ? accent.softBg
                        : "var(--bg-surface)",
                    }}
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                      style={{ backgroundColor: accent.hex }}
                    >
                      {selected && <Check size={10} weight="bold" />}
                    </span>
                    <span className="truncate text-[var(--text-primary)]">
                      {accent.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Bottom Footer: Load Demo Notes & Reset to Default */}
        <div className="shrink-0 space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3.5">
          <button
            type="button"
            onClick={async () => {
              await onLoadDemoNotes();
              setDemoLoaded(true);
              setTimeout(() => setDemoLoaded(false), 2200);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: "var(--accent-border)",
              backgroundColor: "var(--accent-soft)",
              color: "var(--text-primary)",
            }}
          >
            {demoLoaded ? (
              <>
                <Check size={15} weight="bold" className="text-emerald-500" />
                <span>Demo Notes Loaded!</span>
              </>
            ) : (
              <>
                <BookOpenText
                  size={15}
                  weight="duotone"
                  style={{ color: "var(--accent-primary)" }}
                />
                <span>Load Demo Notes</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetSettings}
            disabled={isDefault}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowCounterClockwise size={15} weight="duotone" />
            <span>Reset to Default</span>
          </button>
        </div>
      </aside>
    </>
  );
}

interface FontDropdownProps {
  id: string;
  label: string;
  value: string;
  options: FontOption[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (fontName: string) => void;
}

function FontDropdown({
  id,
  label,
  value,
  options,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: FontDropdownProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedOption =
    options.find((opt) => opt.name === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen, onClose]);

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 rounded-xl border bg-[var(--bg-input)] px-3 py-2 text-left transition hover:border-[var(--border-strong)]"
        style={{
          borderColor: isOpen
            ? "var(--accent-primary)"
            : "var(--border-subtle)",
          boxShadow: isOpen ? "0 0 0 2px var(--accent-ring)" : undefined,
        }}
      >
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-xs font-medium text-[var(--text-primary)] bilingual-ui-line"
            style={{
              fontFamily: `${selectedOption.cssVar}, var(--font-inter), sans-serif`,
            }}
          >
            {selectedOption.name}
          </div>
          <div
            className="truncate text-[11px] text-[var(--text-muted)] bilingual-ui-line"
            style={{
              fontFamily: `${selectedOption.cssVar}, var(--font-inter), sans-serif`,
            }}
          >
            {selectedOption.sample}
          </div>
        </div>
        <CaretDown
          size={13}
          weight="bold"
          className={`shrink-0 text-[var(--text-muted)] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute right-0 left-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-1 shadow-2xl backdrop-blur-md"
        >
          {options.map((opt) => {
            const active = opt.name === value;
            return (
              <li key={opt.name} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.name);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)]"
                  style={
                    active
                      ? { backgroundColor: "var(--accent-soft)" }
                      : undefined
                  }
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] bilingual-ui-line"
                      style={{
                        fontFamily: `${opt.cssVar}, var(--font-inter), sans-serif`,
                      }}
                    >
                      <span className="truncate">{opt.name}</span>
                      <span className="shrink-0 font-sans text-[10px] font-normal text-[var(--text-muted)]">
                        {opt.description}
                      </span>
                    </div>
                    <div
                      className="mt-0.5 truncate text-xs text-[var(--text-secondary)] bilingual-ui-line"
                      style={{
                        fontFamily: `${opt.cssVar}, var(--font-inter), sans-serif`,
                      }}
                    >
                      {opt.sample}
                    </div>
                  </div>
                  {active && (
                    <Check
                      size={14}
                      weight="bold"
                      className="shrink-0"
                      style={{ color: "var(--accent-primary)" }}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
