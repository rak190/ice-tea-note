"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarCheck,
  CaretDown,
  CaretRight,
  ChalkboardTeacher,
  Database,
  FilePlus,
  FileText,
  FolderPlus,
  GraduationCap,
  Layout,
  MagnifyingGlass,
  NotePencil,
  PencilSimple,
  Plus,
  PushPin,
  SidebarSimple,
  Trash,
  X,
} from "@phosphor-icons/react";
import type { Folder, Note, WorkspaceId } from "@/types";
import { extractPlainText } from "@/lib/db";
import { NOTE_TEMPLATES, type NoteTemplateId } from "@/lib/templates";
import { AppLogo } from "@/components/AppLogo";
import { FolderIcon, FolderIconBadge } from "@/components/FolderIcon";
import { FolderIconPickerPopover } from "@/components/FolderIconPickerPopover";

interface SidebarProps {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  activeWorkspace: WorkspaceId;
  folders: Folder[];
  notes: Note[];
  activeNoteId: string | null;
  isTeachingHubActive?: boolean;
  teachingHubBadgeCount?: number;
  onOpenTeachingHub?: () => void;
  onSwitchWorkspace: (workspace: WorkspaceId) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectNote: (noteId: string) => void;
  onCreateNote: (subjectId?: string) => void;
  onCreateNoteFromTemplate: (
    templateId: NoteTemplateId,
    subjectId?: string
  ) => void;
  onOpenNewSubject: (semesterId?: string) => void;
  onOpenNewSemester: () => void;
  onUpdateFolder: (
    folderId: string,
    updates: Partial<Pick<Folder, "icon" | "color" | "name">>
  ) => void;
  onTogglePinNote: (note: Note) => void;
  onDeleteNote: (noteId: string) => void;
  onDeleteFolder: (folder: Folder) => void;
}

export function Sidebar({
  isCollapsed,
  isMobileOpen,
  activeWorkspace,
  folders,
  notes,
  activeNoteId,
  isTeachingHubActive = false,
  teachingHubBadgeCount = 0,
  onOpenTeachingHub,
  onSwitchWorkspace,
  onToggleCollapse,
  onCloseMobile,
  onSelectNote,
  onCreateNote,
  onCreateNoteFromTemplate,
  onOpenNewSubject,
  onOpenNewSemester,
  onUpdateFolder,
  onTogglePinNote,
  onDeleteNote,
  onDeleteFolder,
}: SidebarProps) {
  const [filterQuery, setFilterQuery] = useState("");
  const [isFilterFocused, setIsFilterFocused] = useState(false);
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<
    Record<string, boolean>
  >({});

  const templateMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isTemplateMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        templateMenuRef.current &&
        !templateMenuRef.current.contains(event.target as Node)
      ) {
        setIsTemplateMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isTemplateMenuOpen]);

  const normalizedQuery = filterQuery.trim().toLowerCase();
  const isTeaching = activeWorkspace === "teaching";

  const labels = isTeaching
    ? {
        parentSingular: "Term / Year",
        childSingular: "Grade / Class",
        childPlural: "classes",
        newParentBtn: "+ New Term / Year",
        newChildBtn: "+ New Grade / Class",
        sectionHeading: "Teaching Workspace",
        emptyParent: "No academic years yet.",
        emptyChild: "Add a grade or class...",
        emptyNotes: "No notes in this class yet.",
      }
    : {
        parentSingular: "Semester",
        childSingular: "Subject",
        childPlural: "subjects",
        newParentBtn: "+ New Semester",
        newChildBtn: "+ New Subject",
        sectionHeading: "University Workspace",
        emptyParent: "No semesters yet.",
        emptyChild: "Add a subject...",
        emptyNotes: "No notes in this subject yet.",
      };

  const workspaceFolders = useMemo(
    () =>
      folders.filter(
        (f) => (f.workspace ?? "university") === activeWorkspace
      ),
    [folders, activeWorkspace]
  );

  const workspaceSubjectIds = useMemo(
    () =>
      new Set(
        workspaceFolders
          .filter((f) => f.type === "subject")
          .map((f) => f.id)
      ),
    [workspaceFolders]
  );

  const workspaceNotes = useMemo(
    () => notes.filter((n) => workspaceSubjectIds.has(n.folderId)),
    [notes, workspaceSubjectIds]
  );

  const semesters = useMemo(
    () =>
      workspaceFolders
        .filter((f) => f.type === "semester")
        .sort((a, b) => a.createdAt - b.createdAt),
    [workspaceFolders]
  );

  const subjectsBySemester = useMemo(() => {
    const map = new Map<string, Folder[]>();
    for (const folder of workspaceFolders) {
      if (folder.type !== "subject" || !folder.parentId) continue;
      const list = map.get(folder.parentId) ?? [];
      list.push(folder);
      map.set(folder.parentId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.createdAt - b.createdAt);
    }
    return map;
  }, [workspaceFolders]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Folder>();
    for (const folder of workspaceFolders) {
      if (folder.type === "subject") {
        map.set(folder.id, folder);
      }
    }
    return map;
  }, [workspaceFolders]);

  const matchesNote = useMemo(() => {
    return (note: Note, subjectName?: string): boolean => {
      if (!normalizedQuery) return true;
      const titleMatch = note.title.toLowerCase().includes(normalizedQuery);
      const tagMatch = note.tags.some((t) =>
        t.toLowerCase().includes(normalizedQuery)
      );
      const bodyMatch = extractPlainText(note.contentJSON)
        .toLowerCase()
        .includes(normalizedQuery);
      const subjMatch = subjectName
        ? subjectName.toLowerCase().includes(normalizedQuery)
        : false;
      return titleMatch || tagMatch || bodyMatch || subjMatch;
    };
  }, [normalizedQuery]);

  const notesBySubject = useMemo(() => {
    const map = new Map<string, Note[]>();
    for (const note of workspaceNotes) {
      const subj = subjectMap.get(note.folderId);
      if (!matchesNote(note, subj?.name)) continue;
      const list = map.get(note.folderId) ?? [];
      list.push(note);
      map.set(note.folderId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return map;
  }, [workspaceNotes, subjectMap, matchesNote]);

  const pinnedNotes = useMemo(() => {
    return workspaceNotes
      .filter((n) => {
        if (!n.isPinned) return false;
        const subj = subjectMap.get(n.folderId);
        return matchesNote(n, subj?.name);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [workspaceNotes, subjectMap, matchesNote]);

  const orderedTemplates = useMemo(() => {
    return [...NOTE_TEMPLATES].sort((a, b) => {
      const aMatch = a.recommendedWorkspace === activeWorkspace ? 0 : 1;
      const bMatch = b.recommendedWorkspace === activeWorkspace ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [activeWorkspace]);

  const editingFolder = useMemo(
    () =>
      editingFolderId
        ? folders.find((f) => f.id === editingFolderId) ?? null
        : null,
    [folders, editingFolderId]
  );

  function toggleFolderExpanded(folderId: string) {
    setCollapsedFolderIds((prev) => ({
      ...prev,
      [folderId]: !prev[folderId],
    }));
  }

  function isFolderExpanded(folderId: string): boolean {
    if (normalizedQuery) return true;
    return !collapsedFolderIds[folderId];
  }

  const totalSubjects = workspaceFolders.filter(
    (f) => f.type === "subject"
  ).length;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Workspace navigation"
        className={`no-print fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[var(--text-primary)] transition-all duration-200 ease-out lg:static lg:z-auto ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          isCollapsed
            ? "lg:w-0 lg:overflow-hidden lg:border-r-0"
            : "w-76 shrink-0"
        }`}
      >
        {/* Brand Header with Custom 2D Vector <AppLogo /> */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <AppLogo size={34} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
                  ICE-TEA
                </span>
                <span
                  className="shrink-0 rounded-md border px-1.5 py-0.25 text-[10px] font-semibold tracking-wide"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent-border)",
                    color: "var(--accent-primary)",
                  }}
                >
                  Note
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Local-First • Offline PWA</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isMobileOpen) onCloseMobile();
              else onToggleCollapse();
            }}
            title="Collapse sidebar (Ctrl+\)"
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <SidebarSimple size={18} weight="duotone" />
          </button>
        </div>

        {/* Dual Workspace Switcher: University | Teaching (2D Duotone Icons, Zero Emojis) */}
        <div className="px-3 pt-3 pb-1">
          <div
            role="tablist"
            aria-label="Workspace Switcher"
            className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1"
          >
            {(
              [
                { id: "university", label: "University", Icon: GraduationCap },
                { id: "teaching", label: "Teaching", Icon: ChalkboardTeacher },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeWorkspace === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSwitchWorkspace(id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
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
                  <Icon size={15} weight="duotone" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action Buttons: Split "+ New Note" (Blank / Template) + "+ New Subject / Class" */}
        <div className="space-y-1.5 px-3 pt-2 pb-2">
          <div ref={templateMenuRef} className="relative flex w-full">
            <button
              type="button"
              onClick={() => onCreateNote()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-l-xl px-3 py-2 text-xs font-medium text-white shadow-xs transition hover:opacity-92 active:scale-[0.99]"
              style={{ backgroundColor: "var(--accent-primary)" }}
            >
              <FilePlus size={15} weight="duotone" />
              <span>+ New Note</span>
            </button>
            <button
              type="button"
              onClick={() => setIsTemplateMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isTemplateMenuOpen}
              aria-label="Create note from template"
              title="Create note from template"
              className="flex items-center justify-center gap-0.5 rounded-r-xl border-l border-white/20 px-2.5 py-2 text-white shadow-xs transition hover:opacity-90"
              style={{ backgroundColor: "var(--accent-primary)" }}
            >
              <Layout size={15} weight="duotone" />
              <CaretDown size={12} weight="bold" />
            </button>

            {isTemplateMenuOpen && (
              <div
                role="menu"
                aria-label="Note templates"
                className="absolute top-full right-0 left-0 z-50 mt-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-1.5 text-xs text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
              >
                <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  One-Click Templates
                </div>
                {orderedTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsTemplateMenuOpen(false);
                      onCreateNoteFromTemplate(tpl.id);
                    }}
                    className="flex w-full flex-col rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)]"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-medium text-[var(--text-primary)]">
                        {tpl.name}
                      </span>
                      <span className="shrink-0 rounded-full bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9.5px] font-medium capitalize text-[var(--text-muted)]">
                        {tpl.recommendedWorkspace}
                      </span>
                    </div>
                    <span className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">
                      {tpl.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenNewSubject()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] active:scale-[0.99]"
          >
            <FolderPlus
              size={15}
              weight="duotone"
              style={{ color: "var(--accent-primary)" }}
            />
            <span>{labels.newChildBtn}</span>
          </button>
        </div>

        {/* Quick Filter Input */}
        <div className="px-3 pb-2.5">
          <div className="relative flex items-center">
            <MagnifyingGlass
              size={14}
              weight="duotone"
              className="pointer-events-none absolute left-2.5 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={filterQuery}
              onFocus={() => setIsFilterFocused(true)}
              onBlur={() => setIsFilterFocused(false)}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Quick filter notes or tags..."
              aria-label="Quick filter notes"
              className="w-full rounded-xl border bg-[var(--bg-input)] py-1.5 pr-7 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition"
              style={{
                borderColor: isFilterFocused
                  ? "var(--accent-primary)"
                  : "var(--border-subtle)",
                boxShadow: isFilterFocused
                  ? "0 0 0 2px var(--accent-ring)"
                  : undefined,
              }}
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                aria-label="Clear filter"
                className="absolute right-2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X size={13} weight="bold" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Navigation Tree */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-4">
          {/* Teaching Workspace: Today & Homeroom Hub Shortcut */}
          {isTeaching && onOpenTeachingHub && (
            <button
              type="button"
              onClick={() => {
                onOpenTeachingHub();
                onCloseMobile();
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition"
              style={
                isTeachingHubActive
                  ? {
                      borderColor: "var(--accent-primary)",
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-primary)",
                    }
                  : {
                      borderColor: "var(--border-subtle)",
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                    }
              }
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: isTeachingHubActive
                      ? "var(--accent-primary)"
                      : "var(--bg-canvas)",
                    color: isTeachingHubActive
                      ? "#ffffff"
                      : "var(--accent-primary)",
                  }}
                >
                  <CalendarCheck size={16} weight="duotone" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">
                    Today &amp; Homeroom
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-muted)]">
                    Daily Classes &amp; Admin
                  </p>
                </div>
              </div>
              {teachingHubBadgeCount > 0 && (
                <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
                  {teachingHubBadgeCount}
                </span>
              )}
            </button>
          )}

          {/* Pinned Notes Section */}
          <div>
            <div className="mb-1 flex items-center justify-between px-2">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <PushPin size={13} weight="duotone" className="text-amber-500" />
                Pinned Notes
              </span>
              <span className="rounded-full bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {pinnedNotes.length}
              </span>
            </div>

            {pinnedNotes.length === 0 ? (
              <p className="px-2 py-1.5 text-xs text-[var(--text-muted)]">
                {normalizedQuery
                  ? "No pinned notes match filter."
                  : "Pin important notes for 1-click access."}
              </p>
            ) : (
              <ul className="space-y-0.5">
                {pinnedNotes.map((note) => {
                  const isActive = note.id === activeNoteId;
                  const subj = subjectMap.get(note.folderId);
                  return (
                    <li key={`pinned-${note.id}`} className="group relative">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNote(note.id);
                          onCloseMobile();
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 pr-7 text-left text-xs transition ${
                          isActive
                            ? "font-medium text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        }`}
                        style={
                          isActive
                            ? {
                                backgroundColor: "var(--accent-soft)",
                                boxShadow: "inset 3px 0 0 var(--accent-primary)",
                              }
                            : undefined
                        }
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              subj?.color ?? "var(--accent-primary)",
                          }}
                        />
                        <span className="truncate bilingual-ui-line">
                          {note.title.trim() || "Untitled Note"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinNote(note);
                        }}
                        title="Unpin note"
                        aria-label="Unpin note"
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1 text-amber-500 opacity-0 transition group-hover:opacity-100 hover:bg-[var(--bg-hover)]"
                      >
                        <PushPin size={13} weight="fill" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Semesters/Terms -> Subjects/Classes -> Notes Tree */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-2">
              <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                {labels.sectionHeading}
              </span>
              <button
                type="button"
                onClick={onOpenNewSemester}
                title={labels.newParentBtn}
                className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <span>{labels.newParentBtn}</span>
              </button>
            </div>

            {semesters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-center">
                <p className="text-xs text-[var(--text-muted)]">
                  {labels.emptyParent}
                </p>
                <button
                  type="button"
                  onClick={onOpenNewSemester}
                  className="mt-2 text-xs font-medium hover:underline"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {labels.newParentBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {semesters.map((semester) => {
                  const semExpanded = isFolderExpanded(semester.id);
                  const semSubjects = subjectsBySemester.get(semester.id) ?? [];
                  const visibleSubjects = normalizedQuery
                    ? semSubjects.filter(
                        (subj) =>
                          subj.name.toLowerCase().includes(normalizedQuery) ||
                          (notesBySubject.get(subj.id)?.length ?? 0) > 0
                      )
                    : semSubjects;

                  if (
                    normalizedQuery &&
                    visibleSubjects.length === 0 &&
                    !semester.name.toLowerCase().includes(normalizedQuery)
                  ) {
                    return null;
                  }

                  return (
                    <div key={semester.id} className="space-y-1">
                      {/* Semester / Term Row */}
                      <div className="group flex items-center justify-between rounded-lg px-1.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
                        <button
                          type="button"
                          onClick={() => toggleFolderExpanded(semester.id)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        >
                          {semExpanded ? (
                            <CaretDown
                              size={13}
                              weight="bold"
                              className="shrink-0 text-[var(--text-muted)]"
                            />
                          ) : (
                            <CaretRight
                              size={13}
                              weight="bold"
                              className="shrink-0 text-[var(--text-muted)]"
                            />
                          )}
                          <FolderIcon
                            iconName={semester.icon}
                            size={16}
                            weight="duotone"
                            className="shrink-0"
                            style={{ color: semester.color }}
                          />
                          <span className="truncate bilingual-ui-line">
                            {semester.name}
                          </span>
                        </button>

                        <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onOpenNewSubject(semester.id)}
                            title={`Add ${labels.childSingular.toLowerCase()} to ${semester.name}`}
                            aria-label={`Add ${labels.childSingular} to ${semester.name}`}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          >
                            <Plus size={13} weight="bold" />
                          </button>
                          {semesters.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteFolder(semester)}
                              title={`Delete ${semester.name}`}
                              aria-label={`Delete ${semester.name}`}
                              className="rounded p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-500"
                            >
                              <Trash size={13} weight="duotone" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Children (Subjects / Grades & Classes) */}
                      {semExpanded && (
                        <div className="ml-2.5 border-l border-[var(--border-subtle)] pl-2 space-y-1">
                          {visibleSubjects.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => onOpenNewSubject(semester.id)}
                              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                            >
                              <Plus size={12} weight="bold" />
                              <span>{labels.emptyChild}</span>
                            </button>
                          ) : (
                            visibleSubjects.map((subject) => {
                              const subjExpanded = isFolderExpanded(subject.id);
                              const subjNotes =
                                notesBySubject.get(subject.id) ?? [];

                              return (
                                <div key={subject.id} className="space-y-0.5">
                                  {/* Subject / Class Row with Colorful 2D Icon Badge */}
                                  <div className="group flex items-center justify-between rounded-xl px-1.5 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
                                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleFolderExpanded(subject.id)
                                        }
                                        aria-label={`Toggle ${subject.name}`}
                                        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                      >
                                        {subjExpanded ? (
                                          <CaretDown size={11} weight="bold" />
                                        ) : (
                                          <CaretRight size={11} weight="bold" />
                                        )}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingFolderId(subject.id);
                                        }}
                                        title={`Customize 2D icon & color for ${subject.name}`}
                                        aria-label={`Customize icon for ${subject.name}`}
                                        className="rounded-lg transition hover:scale-105"
                                      >
                                        <FolderIconBadge
                                          iconName={subject.icon}
                                          color={subject.color}
                                        />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleFolderExpanded(subject.id)
                                        }
                                        className="min-w-0 flex-1 text-left"
                                      >
                                        <span className="block truncate font-medium text-[var(--text-primary)] bilingual-ui-line">
                                          {subject.name}
                                        </span>
                                      </button>
                                    </div>

                                    <div className="flex items-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingFolderId(subject.id)
                                        }
                                        title={`Edit icon & color for ${subject.name}`}
                                        aria-label={`Edit icon for ${subject.name}`}
                                        className="rounded p-0.5 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                      >
                                        <PencilSimple
                                          size={12}
                                          weight="duotone"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onCreateNote(subject.id)}
                                        title={`New note in ${subject.name}`}
                                        aria-label={`New note in ${subject.name}`}
                                        className="rounded p-0.5 text-[var(--text-secondary)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                      >
                                        <Plus size={12} weight="bold" />
                                      </button>
                                      {totalSubjects > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => onDeleteFolder(subject)}
                                          title={`Delete ${subject.name}`}
                                          aria-label={`Delete ${subject.name}`}
                                          className="rounded p-0.5 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-500"
                                        >
                                          <Trash size={12} weight="duotone" />
                                        </button>
                                      )}
                                      <span className="min-w-4 text-right text-[10px] text-[var(--text-muted)]">
                                        {subjNotes.length}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Notes inside Subject / Class */}
                                  {subjExpanded && (
                                    <div className="ml-3.5 border-l border-[var(--border-subtle)] pl-2 space-y-0.5">
                                      {subjNotes.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/35 px-2.5 py-2 text-[11px] text-[var(--text-muted)]">
                                          <div className="flex items-center gap-1.5">
                                            <NotePencil
                                              size={13}
                                              weight="duotone"
                                              style={{
                                                color: "var(--accent-primary)",
                                              }}
                                            />
                                            <span>{labels.emptyNotes}</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onCreateNote(subject.id)
                                            }
                                            className="mt-1.5 inline-flex items-center gap-1 font-medium hover:underline"
                                            style={{
                                              color: "var(--accent-primary)",
                                            }}
                                          >
                                            <Plus size={11} weight="bold" />
                                            <span>Create first note</span>
                                          </button>
                                        </div>
                                      ) : (
                                        subjNotes.map((note) => {
                                          const isActive =
                                            note.id === activeNoteId;
                                          return (
                                            <div
                                              key={note.id}
                                              className="group relative flex items-center"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  onSelectNote(note.id);
                                                  onCloseMobile();
                                                }}
                                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 pr-12 text-left text-xs transition ${
                                                  isActive
                                                    ? "font-medium text-[var(--text-primary)]"
                                                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                                }`}
                                                style={
                                                  isActive
                                                    ? {
                                                        backgroundColor:
                                                          "var(--accent-soft)",
                                                        boxShadow:
                                                          "inset 3px 0 0 var(--accent-primary)",
                                                      }
                                                    : undefined
                                                }
                                              >
                                                <FileText
                                                  size={14}
                                                  weight="duotone"
                                                  className="shrink-0"
                                                  style={{
                                                    color: isActive
                                                      ? "var(--accent-primary)"
                                                      : "var(--text-muted)",
                                                  }}
                                                />
                                                <span className="truncate bilingual-ui-line">
                                                  {note.title.trim() ||
                                                    "Untitled Note"}
                                                </span>
                                              </button>

                                              <div className="absolute right-1 flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    onTogglePinNote(note);
                                                  }}
                                                  title={
                                                    note.isPinned
                                                      ? "Unpin note"
                                                      : "Pin note"
                                                  }
                                                  aria-label={
                                                    note.isPinned
                                                      ? "Unpin note"
                                                      : "Pin note"
                                                  }
                                                  className={`rounded p-1 transition hover:bg-[var(--bg-hover)] ${
                                                    note.isPinned
                                                      ? "text-amber-500"
                                                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                                  }`}
                                                >
                                                  <PushPin
                                                    size={13}
                                                    weight={
                                                      note.isPinned
                                                        ? "fill"
                                                        : "duotone"
                                                    }
                                                  />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDeleteNote(note.id);
                                                  }}
                                                  title="Delete note"
                                                  aria-label="Delete note"
                                                  className="rounded p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-500"
                                                >
                                                  <Trash
                                                    size={13}
                                                    weight="duotone"
                                                  />
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        })
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Keyboard Shortcuts Hint & Storage Footer */}
        <div className="shrink-0 border-t border-[var(--border-subtle)] px-3.5 py-2.5 space-y-1.5 text-[10.5px] text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 font-mono text-[9.5px] text-[var(--text-secondary)]">
                Ctrl+K
              </kbd>
              <span>Search</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 font-mono text-[9.5px] text-[var(--text-secondary)]">
                /
              </kbd>
              <span>Insert Block</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 font-mono text-[9.5px] text-[var(--text-secondary)]">
                Ctrl+\
              </kbd>
              <span>Sidebar</span>
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5">
              <Database
                size={13}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span>IndexedDB Local</span>
            </span>
            <span>
              {workspaceNotes.length}{" "}
              {workspaceNotes.length === 1 ? "note" : "notes"} • {totalSubjects}{" "}
              {labels.childPlural}
            </span>
          </div>
        </div>
      </aside>

      {/* Live 2D Icon & Color Picker Popover for Editing Existing Subjects/Classes */}
      {editingFolder && (
        <FolderIconPickerPopover
          folderName={editingFolder.name}
          icon={editingFolder.icon}
          color={editingFolder.color}
          onChange={(patch) => onUpdateFolder(editingFolder.id, patch)}
          onClose={() => setEditingFolderId(null)}
        />
      )}
    </>
  );
}
