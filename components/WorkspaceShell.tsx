"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowsInSimple } from "@phosphor-icons/react";
import type {
  AppSettings,
  Folder,
  FolderType,
  HomeroomChecklistItem,
  Note,
  StudentFollowUp,
  TeachingLogEntry,
  WorkspaceId,
} from "@/types";
import {
  buildContentJSONFromText,
  createNoteInFolder,
  createSemesterFolder,
  createSubjectFolder,
  db,
  deleteFolderCascade,
  deleteNoteById,
  ensureHomeroomStarterChecklists,
  ensureInitialSeed,
  loadDemoNotes,
  resetAppSettings,
  toggleNotePin,
  updateAppSettings,
  updateFolderFields,
  updateTeachingLog,
} from "@/lib/db";
import {
  applySettingsToDocument,
  DEFAULT_SETTINGS,
  normalizeSettings,
} from "@/lib/typography";
import { extractTitleFromMarkdown } from "@/lib/backup";
import { getNoteTemplateById, type NoteTemplateId } from "@/lib/templates";
import { Sidebar } from "@/components/Sidebar";
import { NoteEditor } from "@/components/NoteEditor";
import { AppearancePanel } from "@/components/AppearancePanel";
import { NewSubjectModal } from "@/components/NewSubjectModal";
import { CommandPalette } from "@/components/CommandPalette";
import { PomodoroTimer } from "@/components/PomodoroTimer";
import { TeachingDashboard } from "@/components/TeachingDashboard";

export function WorkspaceShell() {
  const [isReady, setIsReady] = useState(false);
  const [activeView, setActiveView] = useState<"editor" | "teaching-hub">("editor");
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isStudyMode, setIsStudyMode] = useState(false);
  const [pendingMarkdownImport, setPendingMarkdownImport] = useState<{
    noteId: string;
    markdown: string;
  } | null>(null);

  const [folderModal, setFolderModal] = useState<{
    isOpen: boolean;
    mode: FolderType;
    semesterId: string | null;
  }>({
    isOpen: false,
    mode: "subject",
    semesterId: null,
  });

  // Seed initial sample data on first load if IndexedDB is empty (and ensure Teaching starter folders exist)
  useEffect(() => {
    let mounted = true;
    ensureInitialSeed()
      .then(async (initialNoteId) => {
        await ensureHomeroomStarterChecklists();
        if (!mounted) return;
        if (initialNoteId) {
          setActiveNoteId((prev) => prev ?? initialNoteId);
        }
        setIsReady(true);
      })
      .catch((err) => {
        console.error("Failed to initialize ICE-TEA Note DB:", err);
        if (mounted) setIsReady(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K (Command Palette), Ctrl+\ (Sidebar), Escape (Exit Focus Mode)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "\\") {
        event.preventDefault();
        if (!isFocusMode) {
          setIsSidebarCollapsed((prev) => !prev);
        }
        return;
      }

      if (event.key === "Escape" && isFocusMode && !isCommandPaletteOpen) {
        setIsFocusMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFocusMode, isCommandPaletteOpen]);

  const folders = useLiveQuery(() => db.folders.toArray(), [], [] as Folder[]);
  const notes = useLiveQuery(() => db.notes.toArray(), [], [] as Note[]);
  const teachingLogs = useLiveQuery(
    () => db.teachingLogs.toArray(),
    [],
    [] as TeachingLogEntry[]
  );
  const homeroomChecklists = useLiveQuery(
    () => db.homeroomChecklists.toArray(),
    [],
    [] as HomeroomChecklistItem[]
  );
  const studentFollowUps = useLiveQuery(
    () => db.studentFollowUps.toArray(),
    [],
    [] as StudentFollowUp[]
  );
  const rawSettings = useLiveQuery(() => db.settings.get("default"), []);

  const settings: AppSettings = useMemo(
    () =>
      normalizeSettings(
        rawSettings as unknown as Partial<Record<keyof AppSettings, unknown>>
      ),
    [rawSettings]
  );

  const activeWorkspace: WorkspaceId = settings.activeWorkspace;

  useEffect(() => {
    applySettingsToDocument(settings);
  }, [settings]);

  const handleUpdateSettings = useCallback(
    (updates: Partial<Omit<AppSettings, "id">>) => {
      const optimistic = normalizeSettings({
        ...settings,
        ...updates,
        id: "default",
      });
      applySettingsToDocument(optimistic);
      void updateAppSettings(settings, updates);
    },
    [settings]
  );

  function handleResetSettings() {
    applySettingsToDocument(DEFAULT_SETTINGS);
    void resetAppSettings();
  }

  const workspaceFolders = useMemo(
    () =>
      folders.filter(
        (f) => (f.workspace ?? "university") === activeWorkspace
      ),
    [folders, activeWorkspace]
  );

  const semesters = useMemo(
    () =>
      workspaceFolders
        .filter((f) => f.type === "semester")
        .sort((a, b) => a.createdAt - b.createdAt),
    [workspaceFolders]
  );

  const subjects = useMemo(
    () =>
      workspaceFolders
        .filter((f) => f.type === "subject")
        .sort((a, b) => a.createdAt - b.createdAt),
    [workspaceFolders]
  );

  const workspaceSubjectIds = useMemo(
    () => new Set(subjects.map((s) => s.id)),
    [subjects]
  );

  const workspaceNotes = useMemo(
    () => notes.filter((n) => workspaceSubjectIds.has(n.folderId)),
    [notes, workspaceSubjectIds]
  );

  const resolvedActiveNote = useMemo(() => {
    if (workspaceNotes.length === 0) return null;
    if (activeNoteId) {
      const found = workspaceNotes.find((n) => n.id === activeNoteId);
      if (found) return found;
    }
    return (
      [...workspaceNotes].sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null
    );
  }, [workspaceNotes, activeNoteId]);

  function handleSwitchWorkspace(nextWorkspace: WorkspaceId) {
    if (nextWorkspace === activeWorkspace) return;
    handleUpdateSettings({ activeWorkspace: nextWorkspace });
    setActiveNoteId(null);
    setActiveView(nextWorkspace === "teaching" ? "teaching-hub" : "editor");
  }

  const teachingHubBadgeCount = useMemo(() => {
    const remainingDaily = homeroomChecklists.filter(
      (c) => c.periodType === "daily" && !c.isDone
    ).length;
    const openCases = studentFollowUps.filter((f) => !f.resolved).length;
    return remainingDaily + openCases;
  }, [homeroomChecklists, studentFollowUps]);

  const showTeachingHub =
    activeWorkspace === "teaching" && activeView === "teaching-hub";

  async function handleOpenOrCreateLessonNote(entry: TeachingLogEntry) {
    if (entry.noteId) {
      const existing = notes.find((n) => n.id === entry.noteId);
      if (existing) {
        setActiveNoteId(existing.id);
        setActiveView("editor");
        return;
      }
    }

    const targetFolderId =
      entry.folderId && workspaceSubjectIds.has(entry.folderId)
        ? entry.folderId
        : subjects[0]?.id ?? null;

    if (!targetFolderId) {
      setFolderModal({
        isOpen: true,
        mode: semesters.length === 0 ? "semester" : "subject",
        semesterId: semesters[0]?.id ?? null,
      });
      return;
    }

    const title = `${entry.className} — ${entry.lessonTitle} (${entry.date})`;
    const starterBody = [
      `Class: ${entry.className} (${entry.period}) | Date: ${entry.date}`,
      entry.stoppedAt ? `Stopped At: ${entry.stoppedAt}` : "Stopped At: ",
      entry.homework ? `Homework: ${entry.homework}` : "Homework: ",
      "",
      "Teaching Notes & Reflections:",
      "- ",
    ].join("\n");

    const created = await createNoteInFolder(targetFolderId, title, {
      contentJSON: buildContentJSONFromText(starterBody),
      tags: ["lesson-log", entry.className.toLowerCase()],
    });
    await updateTeachingLog(entry.id, { noteId: created.id });
    setActiveNoteId(created.id);
    setActiveView("editor");
  }

  async function resolveTargetSubjectId(
    preferredSubjectId?: string
  ): Promise<string | null> {
    if (preferredSubjectId) return preferredSubjectId;
    if (
      resolvedActiveNote?.folderId &&
      workspaceSubjectIds.has(resolvedActiveNote.folderId)
    ) {
      return resolvedActiveNote.folderId;
    }
    return subjects[0]?.id ?? null;
  }

  async function handleCreateNote(preferredSubjectId?: string) {
    const targetSubjectId = await resolveTargetSubjectId(preferredSubjectId);

    if (!targetSubjectId) {
      setFolderModal({
        isOpen: true,
        mode: semesters.length === 0 ? "semester" : "subject",
        semesterId: semesters[0]?.id ?? null,
      });
      return;
    }

    const created = await createNoteInFolder(targetSubjectId);
    setActiveNoteId(created.id);
    setActiveView("editor");
    setIsMobileSidebarOpen(false);
  }

  async function handleCreateNoteFromTemplate(
    templateId: NoteTemplateId,
    preferredSubjectId?: string
  ) {
    const template = getNoteTemplateById(templateId);
    if (!template) return;

    const targetSubjectId = await resolveTargetSubjectId(preferredSubjectId);
    if (!targetSubjectId) {
      setFolderModal({
        isOpen: true,
        mode: semesters.length === 0 ? "semester" : "subject",
        semesterId: semesters[0]?.id ?? null,
      });
      return;
    }

    const created = await createNoteInFolder(
      targetSubjectId,
      template.defaultTitle,
      {
        contentJSON: template.buildContent(),
        tags: [...template.defaultTags],
      }
    );
    setActiveNoteId(created.id);
    setActiveView("editor");
    setIsMobileSidebarOpen(false);
  }

  async function handleImportMarkdown(filename: string, rawMarkdown: string) {
    let targetSubjectId = await resolveTargetSubjectId();

    if (!targetSubjectId) {
      const sem =
        semesters[0] ??
        (await createSemesterFolder({
          name:
            activeWorkspace === "teaching"
              ? "2026–2027"
              : "Imported Semester",
          workspace: activeWorkspace,
        }));
      const subj = await createSubjectFolder({
        name:
          activeWorkspace === "teaching"
            ? "Imported Class"
            : "Imported Notes",
        parentId: sem.id,
        workspace: activeWorkspace,
        color: "#3b82f6",
        icon: "book-open",
      });
      targetSubjectId = subj.id;
    }

    const { title, bodyMarkdown } = extractTitleFromMarkdown(
      rawMarkdown,
      filename
    );
    const created = await createNoteInFolder(targetSubjectId, title);
    setPendingMarkdownImport({
      noteId: created.id,
      markdown: bodyMarkdown,
    });
    setActiveNoteId(created.id);
  }

  async function handleDeleteNote(noteId: string) {
    await deleteNoteById(noteId);
    if (activeNoteId === noteId) {
      const remaining = workspaceNotes
        .filter((n) => n.id !== noteId)
        .sort((a, b) => b.updatedAt - a.updatedAt);
      setActiveNoteId(remaining[0]?.id ?? null);
    }
  }

  async function handleDeleteFolder(folder: Folder) {
    const confirmed = window.confirm(
      folder.type === "semester"
        ? `Delete "${folder.name}" and all nested folders & notes inside it?`
        : `Delete "${folder.name}" and all notes inside it?`
    );
    if (!confirmed) return;
    await deleteFolderCascade(folder.id);
  }

  if (!isReady) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 shadow-xl">
          <span
            className="inline-block h-2.5 w-2.5 animate-pulse rounded-full"
            style={{ backgroundColor: "var(--accent-primary)" }}
          />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Loading ICE-TEA Note local workspace...
          </span>
        </div>
      </div>
    );
  }

  const typographySignature = `${settings.latinFont}|${settings.khmerHeadingFont}|${settings.fontSize}|${settings.lineHeight}|${settings.contentWidth}`;

  return (
    <div className="print-root flex h-full w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-150">
      {/* 1. Collapsible Left Sidebar (Hidden in Focus Mode) */}
      {!isFocusMode && (
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          activeWorkspace={activeWorkspace}
          folders={folders}
          notes={notes}
          activeNoteId={showTeachingHub ? null : resolvedActiveNote?.id ?? null}
          isTeachingHubActive={showTeachingHub}
          teachingHubBadgeCount={teachingHubBadgeCount}
          onOpenTeachingHub={() => setActiveView("teaching-hub")}
          onSwitchWorkspace={handleSwitchWorkspace}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onSelectNote={(id) => {
            setActiveNoteId(id);
            setActiveView("editor");
          }}
          onCreateNote={(subjectId) => void handleCreateNote(subjectId)}
          onCreateNoteFromTemplate={(tplId, subjectId) =>
            void handleCreateNoteFromTemplate(tplId, subjectId)
          }
          onOpenNewSubject={(semesterId) =>
            setFolderModal({
              isOpen: true,
              mode: "subject",
              semesterId: semesterId ?? semesters[0]?.id ?? null,
            })
          }
          onOpenNewSemester={() =>
            setFolderModal({
              isOpen: true,
              mode: "semester",
              semesterId: null,
            })
          }
          onUpdateFolder={(folderId, updates) =>
            void updateFolderFields(folderId, updates)
          }
          onTogglePinNote={(note) => void toggleNotePin(note.id, note.isPinned)}
          onDeleteNote={(noteId) => void handleDeleteNote(noteId)}
          onDeleteFolder={(folder) => void handleDeleteFolder(folder)}
        />
      )}

      {/* 2. Main Area: Teaching & Homeroom Hub OR Note Editor */}
      {showTeachingHub ? (
        <TeachingDashboard
          teachingFolders={subjects}
          teachingLogs={teachingLogs}
          homeroomChecklists={homeroomChecklists}
          studentFollowUps={studentFollowUps}
          isSidebarCollapsed={isSidebarCollapsed}
          isAppearanceOpen={isAppearanceOpen}
          onOpenSidebar={() => setIsSidebarCollapsed(false)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onToggleAppearance={() => setIsAppearanceOpen((prev) => !prev)}
          onOpenOrCreateLessonNote={handleOpenOrCreateLessonNote}
          onCreateDailyTeachingNote={() => {
            setActiveView("editor");
            void handleCreateNoteFromTemplate("daily-teaching-log");
          }}
        />
      ) : (
        <NoteEditor
          note={resolvedActiveNote}
          activeWorkspace={activeWorkspace}
          folders={folders}
          typographySignature={typographySignature}
          isSidebarCollapsed={isSidebarCollapsed}
          isAppearanceOpen={isAppearanceOpen}
          isFocusMode={isFocusMode}
          isStudyMode={isStudyMode}
          pendingMarkdownImport={pendingMarkdownImport}
          onClearMarkdownImport={() => setPendingMarkdownImport(null)}
          onOpenSidebar={() => setIsSidebarCollapsed(false)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onToggleFocusMode={() => {
            setIsFocusMode((prev) => !prev);
            setIsAppearanceOpen(false);
          }}
          onToggleStudyMode={() => setIsStudyMode((prev) => !prev)}
          onToggleAppearance={() => setIsAppearanceOpen((prev) => !prev)}
          onCreateNote={() => void handleCreateNote()}
          onCreateNoteFromTemplate={(tplId) =>
            void handleCreateNoteFromTemplate(tplId)
          }
          onTogglePinNote={(note) => void toggleNotePin(note.id, note.isPinned)}
          onDeleteNote={(noteId) => void handleDeleteNote(noteId)}
          onImportMarkdown={handleImportMarkdown}
          onBackupRestored={(nextNoteId) => {
            setActiveNoteId(nextNoteId);
          }}
        />
      )}

      {/* 3. Right Slide-Over Appearance & Typography Studio (Hidden in Focus Mode) */}
      {!isFocusMode && (
        <AppearancePanel
          isOpen={isAppearanceOpen}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetSettings={handleResetSettings}
          onLoadDemoNotes={async () => {
            const demoNoteId = await loadDemoNotes();
            handleUpdateSettings({ activeWorkspace: "university" });
            setActiveNoteId(demoNoteId);
          }}
          onClose={() => setIsAppearanceOpen(false)}
        />
      )}

      {/* Floating Exit Focus Mode Pill */}
      {isFocusMode && (
        <button
          type="button"
          onClick={() => setIsFocusMode(false)}
          className="no-print fixed top-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-md transition hover:bg-[var(--bg-surface)]"
        >
          <ArrowsInSimple
            size={15}
            weight="duotone"
            style={{ color: "var(--accent-primary)" }}
          />
          <span>Exit Focus Mode</span>
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1 font-mono text-[10px] text-[var(--text-muted)]">
            Esc
          </kbd>
        </button>
      )}

      {/* Floating Bottom-Right Pomodoro Timer */}
      <PomodoroTimer />

      {/* Global Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        notes={notes}
        folders={folders}
        activeTheme={settings.theme}
        isFocusMode={isFocusMode}
        isStudyMode={isStudyMode}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectNote={(id, targetWorkspace) => {
          if (targetWorkspace && targetWorkspace !== activeWorkspace) {
            handleUpdateSettings({ activeWorkspace: targetWorkspace });
          }
          setActiveNoteId(id);
          setActiveView("editor");
        }}
        onCreateNote={() => void handleCreateNote()}
        onToggleFocusMode={() => {
          setIsFocusMode((prev) => !prev);
          setIsAppearanceOpen(false);
        }}
        onToggleStudyMode={() => setIsStudyMode((prev) => !prev)}
        onOpenAppearance={() => {
          setIsFocusMode(false);
          setIsAppearanceOpen(true);
        }}
        onSelectTheme={(theme) => handleUpdateSettings({ theme })}
      />

      {/* New Subject/Class or Semester/Term Modal */}
      <NewSubjectModal
        isOpen={folderModal.isOpen}
        activeWorkspace={activeWorkspace}
        initialMode={folderModal.mode}
        defaultSemesterId={folderModal.semesterId}
        semesters={semesters}
        onClose={() =>
          setFolderModal((prev) => ({ ...prev, isOpen: false }))
        }
        onCreateSubject={async (params) => {
          const subject = await createSubjectFolder({
            ...params,
            workspace: activeWorkspace,
          });
          const firstNote = await createNoteInFolder(subject.id);
          setActiveNoteId(firstNote.id);
        }}
        onCreateSemester={async (params) => {
          await createSemesterFolder({
            ...params,
            workspace: activeWorkspace,
          });
        }}
      />
    </div>
  );
}
