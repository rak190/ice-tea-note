"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowsOutSimple,
  BookOpenText,
  ChalkboardTeacher,
  FilePlus,
  FileText,
  GraduationCap,
  MagnifyingGlass,
  Palette,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import type { Folder, Note, ThemeId, WorkspaceId } from "@/types";
import { extractPlainText } from "@/lib/db";
import { STUDIO_THEMES } from "@/lib/typography";

interface CommandPaletteProps {
  isOpen: boolean;
  notes: Note[];
  folders: Folder[];
  activeTheme: ThemeId;
  isFocusMode: boolean;
  isStudyMode: boolean;
  onClose: () => void;
  onSelectNote: (noteId: string, workspace?: WorkspaceId) => void;
  onCreateNote: () => void;
  onToggleFocusMode: () => void;
  onToggleStudyMode: () => void;
  onOpenAppearance: () => void;
  onSelectTheme: (theme: ThemeId) => void;
}

interface PaletteEntry {
  id: string;
  group: "Notes" | "Quick Actions" | "Themes";
  title: string;
  subtitle: string;
  badge?: string;
  workspaceBadge?: WorkspaceId;
  swatchHex?: string;
  kind: "note" | "action" | "theme";
  onExecute: () => void;
}

function buildSnippet(body: string, query: string): string {
  const clean = body.replace(/\s+/g, " ").trim();
  if (!clean) return "Empty note";
  if (!query) return clean.slice(0, 96) + (clean.length > 96 ? "…" : "");

  const lowerBody = clean.normalize("NFC").toLowerCase();
  const idx = lowerBody.indexOf(query);
  if (idx === -1) return clean.slice(0, 96) + (clean.length > 96 ? "…" : "");

  const start = Math.max(0, idx - 28);
  const end = Math.min(clean.length, idx + query.length + 58);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < clean.length ? "…" : "";
  return `${prefix}${clean.slice(start, end)}${suffix}`;
}

export function CommandPalette(props: CommandPaletteProps) {
  if (!props.isOpen) return null;
  return <CommandPaletteContent {...props} />;
}

function CommandPaletteContent({
  notes,
  folders,
  activeTheme,
  isFocusMode,
  isStudyMode,
  onClose,
  onSelectNote,
  onCreateNote,
  onToggleFocusMode,
  onToggleStudyMode,
  onOpenAppearance,
  onSelectTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [rawSelectedIdx, setRawSelectedIdx] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  const normalizedQuery = query.trim().normalize("NFC").toLowerCase();

  const subjectMap = useMemo(() => {
    const map = new Map<string, Folder>();
    for (const f of folders) {
      if (f.type === "subject") map.set(f.id, f);
    }
    return map;
  }, [folders]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const noteEntries: PaletteEntry[] = [];
    const sortedNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

    for (const note of sortedNotes) {
      const subject = subjectMap.get(note.folderId);
      const bodyText = extractPlainText(note.contentJSON);
      const titleNorm = (note.title || "Untitled Note")
        .normalize("NFC")
        .toLowerCase();
      const subjNorm = (subject?.name ?? "").normalize("NFC").toLowerCase();
      const tagsNorm = note.tags.join(" ").normalize("NFC").toLowerCase();
      const bodyNorm = bodyText.normalize("NFC").toLowerCase();

      const matches =
        !normalizedQuery ||
        titleNorm.includes(normalizedQuery) ||
        subjNorm.includes(normalizedQuery) ||
        tagsNorm.includes(normalizedQuery) ||
        bodyNorm.includes(normalizedQuery);

      if (matches) {
        const noteWorkspace: WorkspaceId = subject?.workspace ?? "university";
        noteEntries.push({
          id: `note-${note.id}`,
          group: "Notes",
          title: note.title.trim() || "Untitled Note",
          subtitle: `${subject?.name ?? "Note"} — ${buildSnippet(
            bodyText,
            normalizedQuery
          )}`,
          badge: note.isPinned ? "Pinned" : undefined,
          workspaceBadge: noteWorkspace,
          kind: "note",
          onExecute: () => {
            onSelectNote(note.id, noteWorkspace);
            onClose();
          },
        });
      }
    }

    const allActions: PaletteEntry[] = [
      {
        id: "action-new-note",
        group: "Quick Actions",
        title: "Create New Note",
        subtitle: "Add a new bilingual English + Khmer note",
        kind: "action",
        onExecute: () => {
          onCreateNote();
          onClose();
        },
      },
      {
        id: "action-focus-mode",
        group: "Quick Actions",
        title: "Toggle Focus Mode",
        subtitle: "Distraction-free writing without sidebar or extra chrome",
        badge: isFocusMode ? "Active" : "Off",
        kind: "action",
        onExecute: () => {
          onToggleFocusMode();
          onClose();
        },
      },
      {
        id: "action-study-mode",
        group: "Quick Actions",
        title: "Toggle Study Mode (Active Recall)",
        subtitle: "Collapse all toggles and blur highlights until hovered",
        badge: isStudyMode ? "Active" : "Off",
        kind: "action",
        onExecute: () => {
          onToggleStudyMode();
          onClose();
        },
      },
      {
        id: "action-appearance",
        group: "Quick Actions",
        title: "Open Appearance Settings",
        subtitle: "Customize Khmer/English fonts, line height, and colors",
        kind: "action",
        onExecute: () => {
          onOpenAppearance();
          onClose();
        },
      },
    ];
    const actionEntries = allActions.filter((item) => {
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.subtitle.toLowerCase().includes(normalizedQuery)
      );
    });

    const themeEntries: PaletteEntry[] = STUDIO_THEMES.map((theme) => ({
      id: `theme-${theme.id}`,
      group: "Themes" as const,
      title: `Switch Theme: ${theme.name}`,
      subtitle: theme.isDark ? "Dark Studio Palette" : "Light Study Palette",
      badge: activeTheme === theme.id ? "Active" : undefined,
      swatchHex: theme.bgCanvas,
      kind: "theme" as const,
      onExecute: () => {
        onSelectTheme(theme.id);
        onClose();
      },
    })).filter((item) => {
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        "theme".includes(normalizedQuery)
      );
    });

    return [...noteEntries.slice(0, 12), ...actionEntries, ...themeEntries];
  }, [
    notes,
    subjectMap,
    normalizedQuery,
    isFocusMode,
    isStudyMode,
    activeTheme,
    onSelectNote,
    onCreateNote,
    onToggleFocusMode,
    onToggleStudyMode,
    onOpenAppearance,
    onSelectTheme,
    onClose,
  ]);

  const selectedIndex =
    entries.length === 0 ? 0 : Math.min(rawSelectedIdx, entries.length - 1);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-palette-index="${selectedIndex}"]`
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (entries.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setRawSelectedIdx((prev) => (prev + 1) % entries.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setRawSelectedIdx((prev) => (prev - 1 + entries.length) % entries.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      entries[selectedIndex]?.onExecute();
    }
  }

  const groups = useMemo(() => {
    const order: Array<PaletteEntry["group"]> = [
      "Notes",
      "Quick Actions",
      "Themes",
    ];
    return order
      .map((group) => ({
        group,
        items: entries
          .map((entry, idx) => ({ entry, idx }))
          .filter((x) => x.entry.group === group),
      }))
      .filter((g) => g.items.length > 0);
  }, [entries]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3.5">
          <MagnifyingGlass
            size={17}
            weight="duotone"
            className="shrink-0"
            style={{ color: "var(--accent-primary)" }}
          />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setRawSelectedIdx(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search notes (English / ខ្មែរ), tags, or type a command..."
            aria-label="Search notes and commands"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none bilingual-ui-line"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={14} weight="bold" />
            </button>
          )}
          <kbd className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          role="listbox"
          className="max-h-[54vh] overflow-y-auto p-2 space-y-2.5"
        >
          {entries.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No matching notes, actions, or themes found.
            </div>
          ) : (
            groups.map(({ group, items }) => (
              <div key={group}>
                <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map(({ entry, idx }) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        data-palette-index={idx}
                        onMouseEnter={() => setRawSelectedIdx(idx)}
                        onClick={entry.onExecute}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition"
                        style={
                          active
                            ? { backgroundColor: "var(--accent-soft)" }
                            : undefined
                        }
                      >
                        <EntryIcon entry={entry} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-[var(--text-primary)] bilingual-ui-line">
                            {entry.title}
                          </div>
                          <div className="truncate text-[11px] text-[var(--text-muted)] bilingual-ui-line">
                            {entry.subtitle}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {entry.workspaceBadge && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                              style={
                                entry.workspaceBadge === "teaching"
                                  ? {
                                      borderColor: "rgba(16, 185, 129, 0.35)",
                                      backgroundColor:
                                        "rgba(16, 185, 129, 0.12)",
                                      color: "#10b981",
                                    }
                                  : {
                                      borderColor: "var(--border-subtle)",
                                      backgroundColor: "var(--bg-surface)",
                                      color: "var(--text-secondary)",
                                    }
                              }
                            >
                              {entry.workspaceBadge === "teaching" ? (
                                <>
                                  <ChalkboardTeacher
                                    size={11}
                                    weight="duotone"
                                  />
                                  <span>Teaching</span>
                                </>
                              ) : (
                                <>
                                  <GraduationCap size={11} weight="duotone" />
                                  <span>University</span>
                                </>
                              )}
                            </span>
                          )}
                          {entry.badge && (
                            <span
                              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium"
                              style={{ color: "var(--accent-primary)" }}
                            >
                              {entry.badge}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Shortcuts */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2 text-[10.5px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span>English + ភាសាខ្មែរ Search</span>
        </div>
      </div>
    </div>
  );
}

function EntryIcon({ entry }: { entry: PaletteEntry }) {
  if (entry.kind === "theme") {
    return (
      <span
        className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)]"
        style={{ backgroundColor: entry.swatchHex }}
      >
        <Sparkle
          size={15}
          weight="duotone"
          style={{ color: "var(--accent-primary)" }}
        />
      </span>
    );
  }

  if (entry.id === "action-new-note") {
    return (
      <IconFrame>
        <FilePlus size={15} weight="duotone" />
      </IconFrame>
    );
  }
  if (entry.id === "action-focus-mode") {
    return (
      <IconFrame>
        <ArrowsOutSimple size={15} weight="duotone" />
      </IconFrame>
    );
  }
  if (entry.id === "action-study-mode") {
    return (
      <IconFrame>
        <BookOpenText size={15} weight="duotone" />
      </IconFrame>
    );
  }
  if (entry.id === "action-appearance") {
    return (
      <IconFrame>
        <Palette size={15} weight="duotone" />
      </IconFrame>
    );
  }

  return (
    <IconFrame>
      <FileText size={15} weight="duotone" />
    </IconFrame>
  );
}

function IconFrame({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      style={{ color: "var(--accent-primary)" }}
    >
      {children}
    </span>
  );
}
