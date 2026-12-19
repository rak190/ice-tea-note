"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Editor, JSONContent } from "@tiptap/core";
import {
  ArrowsOutSimple,
  BookOpenText,
  CheckCircle,
  CircleNotch,
  Clock,
  FilePlus,
  Hash,
  Layout,
  MagnifyingGlass,
  Plus,
  PushPin,
  SidebarSimple,
  SlidersHorizontal,
  Trash,
  WifiHigh,
  WifiSlash,
  X,
} from "@phosphor-icons/react";
import type { Folder, Note, NoteContentDoc, WorkspaceId } from "@/types";
import {
  extractPlainText,
  normalizeToTiptapJSON,
  serializeTiptapToContentDoc,
  updateNoteFields,
} from "@/lib/db";
import { downloadTextFile, sanitizeFilename } from "@/lib/backup";
import { NOTE_TEMPLATES, type NoteTemplateId } from "@/lib/templates";
import { FolderIcon } from "@/components/FolderIcon";
import { EmptyStateIllustration } from "@/components/EmptyStateIllustration";
import { TiptapBlockEditor } from "@/components/editor/TiptapBlockEditor";
import { ExportBackupMenu } from "@/components/ExportBackupMenu";

interface NoteEditorProps {
  note: Note | null;
  activeWorkspace: WorkspaceId;
  folders: Folder[];
  typographySignature: string;
  isSidebarCollapsed: boolean;
  isAppearanceOpen: boolean;
  isFocusMode: boolean;
  isStudyMode: boolean;
  pendingMarkdownImport?: { noteId: string; markdown: string } | null;
  onClearMarkdownImport?: () => void;
  onOpenSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenCommandPalette: () => void;
  onToggleFocusMode: () => void;
  onToggleStudyMode: () => void;
  onToggleAppearance: () => void;
  onCreateNote: () => void;
  onCreateNoteFromTemplate: (templateId: NoteTemplateId) => void;
  onTogglePinNote: (note: Note) => void;
  onDeleteNote: (noteId: string) => void;
  onImportMarkdown: (filename: string, content: string) => Promise<void>;
  onBackupRestored: (nextNoteId: string | null) => void;
}

function countBilingualWordsAndChars(text: string): {
  words: number;
  chars: number;
} {
  const chars = Array.from(text).length;
  const trimmed = text.trim();
  if (!trimmed) {
    return { words: 0, chars };
  }

  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
      let words = 0;
      for (const segment of segmenter.segment(trimmed)) {
        if (segment.isWordLike) {
          words += 1;
        }
      }
      return { words, chars };
    } catch {
      // Fallback below
    }
  }

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  return { words, chars };
}

function formatTimestamp(epochMs: number): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(epochMs));
  } catch {
    return "";
  }
}

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function NoteEditor({
  note,
  activeWorkspace,
  folders,
  typographySignature,
  isSidebarCollapsed,
  isAppearanceOpen,
  isFocusMode,
  isStudyMode,
  pendingMarkdownImport,
  onClearMarkdownImport,
  onOpenSidebar,
  onOpenMobileSidebar,
  onOpenCommandPalette,
  onToggleFocusMode,
  onToggleStudyMode,
  onToggleAppearance,
  onCreateNote,
  onCreateNoteFromTemplate,
  onTogglePinNote,
  onDeleteNote,
  onImportMarkdown,
  onBackupRestored,
}: NoteEditorProps) {
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [showEmptyTemplates, setShowEmptyTemplates] = useState(false);
  const activeEditorRef = useRef<Editor | null>(null);

  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => !navigator.onLine,
    () => false
  );

  const currentSubject = useMemo(
    () => folders.find((f) => f.id === note?.folderId) ?? null,
    [folders, note?.folderId]
  );

  const noteWorkspace = currentSubject?.workspace ?? activeWorkspace;

  const subjects = useMemo(
    () =>
      folders
        .filter(
          (f) =>
            f.type === "subject" &&
            (f.workspace ?? "university") === noteWorkspace
        )
        .sort((a, b) => a.createdAt - b.createdAt),
    [folders, noteWorkspace]
  );

  const currentSemester = useMemo(
    () =>
      currentSubject?.parentId
        ? folders.find((f) => f.id === currentSubject.parentId) ?? null
        : null,
    [folders, currentSubject]
  );

  const orderedTemplates = useMemo(
    () =>
      [...NOTE_TEMPLATES].sort((a, b) => {
        const aMatch = a.recommendedWorkspace === activeWorkspace ? 0 : 1;
        const bMatch = b.recommendedWorkspace === activeWorkspace ? 0 : 1;
        return aMatch - bMatch;
      }),
    [activeWorkspace]
  );

  const handleEditorReady = useCallback((editor: Editor | null) => {
    activeEditorRef.current = editor;
  }, []);

  const handleExportMarkdown = useCallback(() => {
    if (!note || !activeEditorRef.current) return;
    const editorWithMd = activeEditorRef.current as Editor & {
      getMarkdown?: () => string;
    };
    const bodyMd =
      typeof editorWithMd.getMarkdown === "function"
        ? editorWithMd.getMarkdown()
        : extractPlainText(note.contentJSON);

    const titleHeading = note.title.trim() ? `# ${note.title.trim()}\n\n` : "";
    const fullMarkdown = `${titleHeading}${bodyMd}`;
    const filename = `${sanitizeFilename(note.title, "icetea-note")}.md`;
    downloadTextFile(filename, fullMarkdown, "text/markdown;charset=utf-8");
  }, [note]);

  const initialMarkdownForNote =
    note &&
    pendingMarkdownImport &&
    pendingMarkdownImport.noteId === note.id
      ? pendingMarkdownImport.markdown
      : null;

  return (
    <main className="print-main flex min-w-0 flex-1 flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Workspace Header (Hidden in Focus Mode & Print) */}
      {!isFocusMode && (
        <header className="no-print flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 px-4 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open navigation drawer"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <SidebarSimple size={18} weight="duotone" />
            </button>

            {/* Desktop uncollapse button */}
            {isSidebarCollapsed && (
              <button
                type="button"
                onClick={onOpenSidebar}
                title="Expand sidebar (Ctrl+\)"
                aria-label="Expand sidebar"
                className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
              >
                <SidebarSimple size={18} weight="duotone" />
              </button>
            )}

            {/* Breadcrumb */}
            {note ? (
              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--text-secondary)]"
              >
                {currentSemester && (
                  <>
                    <span className="hidden truncate xl:inline">
                      {currentSemester.name}
                    </span>
                    <span className="hidden text-[var(--text-muted)] xl:inline">
                      /
                    </span>
                  </>
                )}
                {currentSubject && (
                  <>
                    <span
                      className="hidden items-center gap-1.5 truncate font-medium sm:inline-flex"
                      style={{ color: currentSubject.color }}
                    >
                      <FolderIcon
                        iconName={currentSubject.icon}
                        size={15}
                        weight="duotone"
                        className="shrink-0"
                      />
                      <span className="truncate">{currentSubject.name}</span>
                    </span>
                    <span className="hidden text-[var(--text-muted)] sm:inline">
                      /
                    </span>
                  </>
                )}
                <span className="truncate font-medium text-[var(--text-primary)] bilingual-ui-line">
                  {note.title.trim() || "Untitled Note"}
                </span>
              </nav>
            ) : (
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {activeWorkspace === "teaching"
                  ? "Teaching Workspace"
                  : "University Workspace"}
              </span>
            )}
          </div>

          {/* Right Top Toolbar */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Command Palette Search Trigger */}
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Command Palette & Search (Ctrl+K)"
              aria-label="Open Command Palette (Ctrl+K)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <MagnifyingGlass size={14} weight="duotone" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1 font-mono text-[10px] text-[var(--text-muted)] lg:inline-block">
                Ctrl+K
              </kbd>
            </button>

            {/* Study Mode (Active Recall) Toggle */}
            <button
              type="button"
              onClick={onToggleStudyMode}
              aria-pressed={isStudyMode}
              title="Active Recall Study Mode: collapses toggles & blurs highlights"
              className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
              style={
                isStudyMode
                  ? {
                      backgroundColor: "rgba(245, 158, 11, 0.16)",
                      borderColor: "rgba(245, 158, 11, 0.45)",
                      color: "#f59e0b",
                    }
                  : {
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              <BookOpenText size={15} weight="duotone" />
              <span className="hidden sm:inline">Study</span>
            </button>

            {/* Focus Mode Toggle */}
            <button
              type="button"
              onClick={onToggleFocusMode}
              title="Focus Mode (distraction-free writing)"
              aria-label="Toggle Focus Mode"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <ArrowsOutSimple size={15} weight="duotone" />
              <span className="hidden lg:inline">Focus</span>
            </button>

            {/* Auto-Save Status Indicator */}
            {note && (
              <span
                role="status"
                aria-live="polite"
                className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium xl:inline-flex"
              >
                {saveState === "saving" ? (
                  <>
                    <CircleNotch
                      size={13}
                      weight="duotone"
                      className="animate-spin"
                      style={{ color: "var(--accent-primary)" }}
                    />
                    <span style={{ color: "var(--accent-primary)" }}>
                      Saving...
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle
                      size={13}
                      weight="duotone"
                      className="text-emerald-500"
                    />
                    <span className="text-[var(--text-secondary)]">Saved</span>
                  </>
                )}
              </span>
            )}

            {/* Offline Badge (always visible when offline) */}
            {isOffline ? (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold"
                style={{ color: "var(--study-banner-text)" }}
                title="You are offline — notes continue auto-saving locally to IndexedDB"
              >
                <WifiSlash size={13} weight="duotone" />
                <span>Offline</span>
              </span>
            ) : (
              <span
                className="hidden items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 2xl:inline-flex"
                title="Local-first storage active"
              >
                <WifiHigh size={13} weight="duotone" />
              </span>
            )}

            {note && (
              <>
                <button
                  type="button"
                  onClick={() => onTogglePinNote(note)}
                  title={note.isPinned ? "Unpin note" : "Pin note"}
                  aria-label={note.isPinned ? "Unpin note" : "Pin note"}
                  className={`rounded-lg p-1.5 transition ${
                    note.isPinned
                      ? "bg-amber-500/15 text-amber-500 hover:bg-amber-500/25"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <PushPin
                    size={16}
                    weight={note.isPinned ? "fill" : "duotone"}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  title="Delete note"
                  aria-label="Delete note"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-rose-500/15 hover:text-rose-500"
                >
                  <Trash size={16} weight="duotone" />
                </button>
              </>
            )}

            {/* Export, Import & Backup Dropdown */}
            <ExportBackupMenu
              hasActiveNote={Boolean(note)}
              onExportMarkdown={handleExportMarkdown}
              onImportMarkdown={onImportMarkdown}
              onBackupRestored={onBackupRestored}
            />

            {/* Appearance Slide-Over Toggle Button */}
            <button
              type="button"
              onClick={onToggleAppearance}
              aria-expanded={isAppearanceOpen}
              className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
              style={
                isAppearanceOpen
                  ? {
                      backgroundColor: "var(--accent-soft)",
                      borderColor: "var(--accent-border)",
                      color: "var(--text-primary)",
                    }
                  : {
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }
              }
            >
              <SlidersHorizontal
                size={15}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span className="hidden sm:inline">Appearance</span>
            </button>
          </div>
        </header>
      )}

      {/* Study Mode Active Banner */}
      {isStudyMode && note && (
        <div
          className="no-print flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2 text-xs"
          style={{
            backgroundColor: "var(--study-banner-bg)",
            borderColor: "var(--study-banner-border)",
            color: "var(--study-banner-text)",
          }}
        >
          <div className="flex items-center gap-2">
            <BookOpenText size={16} weight="duotone" className="shrink-0" />
            <span className="font-medium">
              Study Mode Active — Toggles collapsed &amp; highlights blurred.
              Hover over any blurred highlight to reveal.
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleStudyMode}
            className="shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85"
            style={{
              borderColor: "var(--study-banner-border)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--study-banner-text)",
            }}
          >
            Exit Study Mode
          </button>
        </div>
      )}

      {/* Main Writing Canvas OR 2D Flat-Vector Empty State */}
      {note ? (
        <NoteEditorSurface
          key={note.id}
          note={note}
          subjects={subjects}
          currentSubject={currentSubject}
          typographySignature={typographySignature}
          isFocusMode={isFocusMode}
          isStudyMode={isStudyMode}
          initialMarkdown={initialMarkdownForNote}
          onClearMarkdownImport={onClearMarkdownImport}
          onEditorReady={handleEditorReady}
          onSaveStateChange={setSaveState}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <EmptyStateIllustration className="mb-3" />
          <h2 className="note-heading-typography text-lg font-bold text-[var(--text-primary)]">
            {activeWorkspace === "teaching"
              ? "Ready to plan your next class — ត្រៀមផែនការបង្រៀនថ្មី"
              : "Start your bilingual notes — ចាប់ផ្តើមកំណត់ត្រាថ្មី"}
          </h2>
          <p className="note-body-typography mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
            Create a blank bilingual English + Khmer note or pick a ready-made
            template for lectures, lesson plans, homeroom logs, or class quizzes.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onCreateNote}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-92"
              style={{ backgroundColor: "var(--accent-primary)" }}
            >
              <FilePlus size={16} weight="duotone" />
              <span>Blank Note</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmptyTemplates((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              <Layout
                size={16}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span>Pick a Template</span>
            </button>
          </div>

          {showEmptyTemplates && (
            <div className="mt-5 grid w-full max-w-xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
              {orderedTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setShowEmptyTemplates(false);
                    onCreateNoteFromTemplate(tpl.id);
                  }}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]"
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {tpl.name}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {tpl.subtitle}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

interface NoteEditorSurfaceProps {
  note: Note;
  subjects: Folder[];
  currentSubject: Folder | null;
  typographySignature: string;
  isFocusMode: boolean;
  isStudyMode: boolean;
  initialMarkdown: string | null;
  onClearMarkdownImport?: () => void;
  onEditorReady: (editor: Editor | null) => void;
  onSaveStateChange: (state: "saved" | "saving") => void;
}

function NoteEditorSurface({
  note,
  subjects,
  currentSubject,
  typographySignature,
  isFocusMode,
  isStudyMode,
  initialMarkdown,
  onClearMarkdownImport,
  onEditorReady,
  onSaveStateChange,
}: NoteEditorSurfaceProps) {
  const [title, setTitle] = useState<string>(() => note.title);
  const [plainText, setPlainText] = useState<string>(() =>
    extractPlainText(note.contentJSON)
  );
  const [tagInput, setTagInput] = useState("");
  const [isAddingTag, setIsAddingTag] = useState(false);

  const [initialEditorPayload] = useState<{
    content: JSONContent | string;
    contentType: "json" | "markdown";
  }>(() => {
    if (initialMarkdown !== null) {
      return { content: initialMarkdown, contentType: "markdown" };
    }
    return {
      content: normalizeToTiptapJSON(note.contentJSON),
      contentType: "json",
    };
  });

  const formattedUpdatedAt = useMemo(
    () => formatTimestamp(note.updatedAt),
    [note.updatedAt]
  );

  const pendingSaveRef = useRef<{
    title?: string;
    contentJSON?: NoteContentDoc;
  } | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    onSaveStateChange("saved");
  }, [note.id, onSaveStateChange]);

  useEffect(() => {
    if (initialMarkdown !== null) {
      onClearMarkdownImport?.();
    }
  }, [initialMarkdown, onClearMarkdownImport]);

  useEffect(() => {
    const el = titleTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title, typographySignature]);

  useEffect(() => {
    const noteId = note.id;
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (pendingSaveRef.current) {
        const snapshot = pendingSaveRef.current;
        pendingSaveRef.current = null;
        void updateNoteFields(noteId, snapshot);
      }
    };
  }, [note.id]);

  const scheduleAutoSave = useCallback(
    (patch: { title?: string; contentJSON?: NoteContentDoc }) => {
      onSaveStateChange("saving");
      pendingSaveRef.current = {
        ...pendingSaveRef.current,
        ...patch,
      };

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(async () => {
        const payload = pendingSaveRef.current;
        pendingSaveRef.current = null;
        if (!payload) return;

        await updateNoteFields(note.id, payload);
        onSaveStateChange("saved");
      }, 500);
    },
    [note.id, onSaveStateChange]
  );

  function handleTitleChange(value: string) {
    const singleLine = value.replace(/\r?\n/g, " ");
    setTitle(singleLine);
    scheduleAutoSave({ title: singleLine });
  }

  const handleEditorChange = useCallback(
    (json: JSONContent, extractedText: string) => {
      setPlainText(extractedText);
      const serialized = serializeTiptapToContentDoc(json, extractedText);
      scheduleAutoSave({ contentJSON: serialized });
    },
    [scheduleAutoSave]
  );

  async function handleAddTag(raw: string) {
    const cleaned = raw.trim().replace(/^#+/, "");
    if (!cleaned) {
      setTagInput("");
      setIsAddingTag(false);
      return;
    }
    if (!note.tags.includes(cleaned)) {
      await updateNoteFields(note.id, {
        tags: [...note.tags, cleaned],
      });
    }
    setTagInput("");
  }

  async function handleRemoveTag(tagToRemove: string) {
    await updateNoteFields(note.id, {
      tags: note.tags.filter((t) => t !== tagToRemove),
    });
  }

  async function handleMoveSubject(nextFolderId: string) {
    if (nextFolderId && nextFolderId !== note.folderId) {
      await updateNoteFields(note.id, { folderId: nextFolderId });
    }
  }

  const stats = useMemo(
    () => countBilingualWordsAndChars(plainText),
    [plainText]
  );

  return (
    <div className="print-scroll-container flex-1 overflow-y-auto">
      <div
        className="print-content mx-auto flex min-h-full w-full flex-col px-6 pt-10 pb-28 transition-[max-width] duration-200 sm:px-12"
        style={{ maxWidth: "var(--note-max-width)" }}
      >
        {/* Editable Note Title */}
        <textarea
          ref={titleTextareaRef}
          rows={1}
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Untitled Note — ចំណងជើងកំណត់ត្រា..."
          aria-label="Note title"
          className="note-heading-typography w-full resize-none overflow-hidden bg-transparent py-1 font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          style={{
            fontFamily: "var(--font-note-heading)",
            fontSize: "calc(var(--note-font-size) * 1.82)",
            lineHeight: 1.62,
          }}
        />

        {/* Metadata Bar */}
        {!isFocusMode && (
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2.5 border-y border-[var(--border-subtle)] py-3 text-xs">
            {/* Subject / Class Badge Selector */}
            <div className="relative inline-flex items-center">
              <span
                className="pointer-events-none absolute left-2.5 flex items-center"
                style={{
                  color: currentSubject?.color ?? "var(--accent-primary)",
                }}
              >
                <FolderIcon
                  iconName={currentSubject?.icon ?? "BookBookmark"}
                  size={15}
                  weight="duotone"
                />
              </span>
              <select
                aria-label="Note subject"
                value={note.folderId}
                onChange={(e) => handleMoveSubject(e.target.value)}
                className="cursor-pointer appearance-none rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1 pr-3.5 pl-7.5 text-xs font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border-strong)]"
                style={{
                  borderColor: currentSubject
                    ? `${currentSubject.color}48`
                    : undefined,
                  backgroundColor: currentSubject
                    ? `${currentSubject.color}16`
                    : undefined,
                }}
              >
                {subjects.map((subj) => (
                  <option
                    key={subj.id}
                    value={subj.id}
                    className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  >
                    {subj.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Last Updated Timestamp */}
            <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Clock
                size={14}
                weight="duotone"
                className="text-[var(--text-muted)]"
              />
              <span>
                {formattedUpdatedAt
                  ? `Updated ${formattedUpdatedAt}`
                  : "Updated moments ago"}
              </span>
            </div>

            {/* Word & Character Count */}
            <div className="no-print note-code-typography ml-auto flex items-center gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
              <span>
                {stats.words} {stats.words === 1 ? "word" : "words"}
              </span>
              <span className="text-[var(--text-muted)]">|</span>
              <span>
                {stats.chars} {stats.chars === 1 ? "char" : "chars"}
              </span>
            </div>
          </div>
        )}

        {/* Editable Tags Row */}
        {!isFocusMode && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className="group inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]"
              >
                <Hash
                  size={12}
                  weight="duotone"
                  style={{ color: "var(--accent-primary)" }}
                />
                <span
                  className="bilingual-ui-line text-[var(--text-primary)]"
                  style={{ fontFamily: "var(--font-note-body)" }}
                >
                  {tag}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="no-print ml-0.5 rounded-full p-0.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={11} weight="bold" />
                </button>
              </span>
            ))}

            {isAddingTag ? (
              <input
                type="text"
                autoFocus
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onBlur={() => {
                  void handleAddTag(tagInput);
                  setIsAddingTag(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    void handleAddTag(tagInput);
                  } else if (e.key === "Escape") {
                    setTagInput("");
                    setIsAddingTag(false);
                  }
                }}
                placeholder="tag name..."
                aria-label="New tag name"
                className="no-print w-28 rounded-lg border bg-[var(--bg-input)] px-2 py-0.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                style={{
                  borderColor: "var(--accent-primary)",
                  boxShadow: "0 0 0 2px var(--accent-ring)",
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="no-print inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--border-strong)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Plus size={12} weight="bold" />
                <span>Add tag</span>
              </button>
            )}
          </div>
        )}

        {/* TipTap v3 Notion-Style Block Editor */}
        <div className="mt-6 flex flex-1 flex-col">
          <TiptapBlockEditor
            initialContent={initialEditorPayload.content}
            initialContentType={initialEditorPayload.contentType}
            isStudyMode={isStudyMode}
            onEditorReady={onEditorReady}
            onChange={handleEditorChange}
          />
        </div>
      </div>
    </div>
  );
}
