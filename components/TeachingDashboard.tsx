"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowCounterClockwise,
  BookOpenText,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChalkboardTeacher,
  CheckCircle,
  Checks,
  Circle,
  CopySimple,
  FilePlus,
  FileText,
  ListChecks,
  MagnifyingGlass,
  PhoneCall,
  Plus,
  SidebarSimple,
  SlidersHorizontal,
  Trash,
  UserCircleCheck,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react";
import type {
  ChecklistPeriod,
  Folder,
  HomeroomChecklistItem,
  StudentFollowUp,
  StudentFollowUpCategory,
  TeachingLogEntry,
  TeachingLogStatus,
} from "@/types";
import {
  createHomeroomChecklistItem,
  createStudentFollowUp,
  createTeachingLog,
  deleteHomeroomChecklistItem,
  deleteStudentFollowUp,
  deleteTeachingLog,
  duplicateTeachingLogForClass,
  getTodayDateISO,
  resetHomeroomChecklistPeriod,
  toggleHomeroomChecklistItem,
  updateStudentFollowUp,
  updateTeachingLog,
} from "@/lib/db";

interface TeachingDashboardProps {
  teachingFolders: Folder[];
  teachingLogs: TeachingLogEntry[];
  homeroomChecklists: HomeroomChecklistItem[];
  studentFollowUps: StudentFollowUp[];
  isSidebarCollapsed: boolean;
  isAppearanceOpen: boolean;
  onOpenSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenCommandPalette: () => void;
  onToggleAppearance: () => void;
  onOpenOrCreateLessonNote: (entry: TeachingLogEntry) => Promise<void>;
  onCreateDailyTeachingNote: () => void;
}

type DashboardTab = "daily-log" | "homeroom";

const PERIOD_OPTIONS = ["P1", "P2", "P3", "P4", "P5", "P6", "Morning", "Afternoon"];

const CHECKLIST_TABS: Array<{
  id: ChecklistPeriod;
  label: string;
  khmer: string;
}> = [
  { id: "daily", label: "Daily", khmer: "ប្រចាំថ្ងៃ" },
  { id: "weekly", label: "Weekly", khmer: "ប្រចាំសប្តាហ៍" },
  { id: "monthly", label: "Monthly", khmer: "ប្រចាំខែ" },
  { id: "term", label: "Term", khmer: "ប្រចាំឆមាស" },
];

const FOLLOWUP_CATEGORIES: Array<{
  id: StudentFollowUpCategory;
  label: string;
  khmer: string;
  badgeClass: string;
}> = [
  {
    id: "absent-late",
    label: "Absent / Late",
    khmer: "អវត្តមាន / យឺត",
    badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  {
    id: "behavior",
    label: "Behavior",
    khmer: "វិន័យ / អាកប្បកិរិយា",
    badgeClass: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  },
  {
    id: "academic",
    label: "Academic",
    khmer: "ការសិក្សា",
    badgeClass: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  },
  {
    id: "health-other",
    label: "Health / Other",
    khmer: "សុខភាព / ផ្សេងៗ",
    badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
];

function shiftDateISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, "0");
  const nd = String(dt.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

function formatReadableDate(dateISO: string): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(dt);
  } catch {
    return dateISO;
  }
}

function nextStatus(current: TeachingLogStatus): TeachingLogStatus {
  if (current === "planned") return "taught";
  if (current === "taught") return "needs-review";
  return "planned";
}

function getStatusMeta(status: TeachingLogStatus): {
  label: string;
  khmer: string;
  className: string;
} {
  if (status === "taught") {
    return {
      label: "Taught",
      khmer: "បានបង្រៀន",
      className: "border-emerald-500/35 bg-emerald-500/15 text-emerald-400",
    };
  }
  if (status === "needs-review") {
    return {
      label: "Needs Review",
      khmer: "ត្រូវរំលឹកឡើងវិញ",
      className: "border-amber-500/35 bg-amber-500/15 text-amber-400",
    };
  }
  return {
    label: "Planned",
    khmer: "គ្រោងបង្រៀន",
    className: "border-blue-500/35 bg-blue-500/15 text-blue-400",
  };
}

export function TeachingDashboard({
  teachingFolders,
  teachingLogs,
  homeroomChecklists,
  studentFollowUps,
  isSidebarCollapsed,
  isAppearanceOpen,
  onOpenSidebar,
  onOpenMobileSidebar,
  onOpenCommandPalette,
  onToggleAppearance,
  onOpenOrCreateLessonNote,
  onCreateDailyTeachingNote,
}: TeachingDashboardProps) {
  const todayISO = getTodayDateISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [activeTab, setActiveTab] = useState<DashboardTab>("daily-log");

  // Daily Lesson Log state
  const [logScope, setLogScope] = useState<"date" | "all">("date");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [isAddLogOpen, setIsAddLogOpen] = useState<boolean>(false);
  const [newClassName, setNewClassName] = useState("8A");
  const [newPeriod, setNewPeriod] = useState("P1");
  const [newFolderId, setNewFolderId] = useState<string>(
    teachingFolders[0]?.id ?? ""
  );
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newStoppedAt, setNewStoppedAt] = useState("");
  const [newHomework, setNewHomework] = useState("");
  const [newStatus, setNewStatus] = useState<TeachingLogStatus>("planned");

  // Copy-to-class inline popover state
  const [copyingLogId, setCopyingLogId] = useState<string | null>(null);
  const [copyTargetClass, setCopyTargetClass] = useState("");

  // Homeroom Checklist state
  const [checklistPeriod, setChecklistPeriod] =
    useState<ChecklistPeriod>("daily");
  const [newChecklistTitle, setNewChecklistTitle] = useState("");

  // Student Follow-Up state
  const [followUpFilter, setFollowUpFilter] = useState<"open" | "all">("open");
  const [fuStudentName, setFuStudentName] = useState("");
  const [fuClassName, setFuClassName] = useState("8A");
  const [fuCategory, setFuCategory] =
    useState<StudentFollowUpCategory>("absent-late");
  const [fuNote, setFuNote] = useState("");
  const [fuAction, setFuAction] = useState("");

  const folderNameById = useMemo(() => {
    const map = new Map<string, Folder>();
    for (const f of teachingFolders) {
      map.set(f.id, f);
    }
    return map;
  }, [teachingFolders]);

  // KPI metrics
  const logsForSelectedDate = useMemo(
    () => teachingLogs.filter((l) => l.date === selectedDate),
    [teachingLogs, selectedDate]
  );

  const taughtTodayCount = useMemo(
    () => logsForSelectedDate.filter((l) => l.status === "taught").length,
    [logsForSelectedDate]
  );

  const dailyChecklists = useMemo(
    () => homeroomChecklists.filter((c) => c.periodType === "daily"),
    [homeroomChecklists]
  );
  const dailyDoneCount = useMemo(
    () => dailyChecklists.filter((c) => c.isDone).length,
    [dailyChecklists]
  );

  const openFollowUpsCount = useMemo(
    () => studentFollowUps.filter((f) => !f.resolved).length,
    [studentFollowUps]
  );

  // Filtered teaching logs
  const visibleLogs = useMemo(() => {
    return teachingLogs
      .filter((entry) => {
        if (logScope === "date" && entry.date !== selectedDate) return false;
        if (folderFilter !== "all" && entry.folderId !== folderFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        if (a.period !== b.period) return a.period.localeCompare(b.period);
        return b.createdAt - a.createdAt;
      });
  }, [teachingLogs, logScope, selectedDate, folderFilter]);

  // Active period checklist items
  const activeChecklistItems = useMemo(
    () =>
      homeroomChecklists
        .filter((item) => item.periodType === checklistPeriod)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt),
    [homeroomChecklists, checklistPeriod]
  );

  const activeChecklistDone = useMemo(
    () => activeChecklistItems.filter((i) => i.isDone).length,
    [activeChecklistItems]
  );

  const activeChecklistPct =
    activeChecklistItems.length > 0
      ? Math.round((activeChecklistDone / activeChecklistItems.length) * 100)
      : 0;

  // Filtered student follow-ups
  const visibleFollowUps = useMemo(() => {
    return studentFollowUps
      .filter((f) => (followUpFilter === "open" ? !f.resolved : true))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [studentFollowUps, followUpFilter]);

  async function handleAddTeachingLog(e: FormEvent) {
    e.preventDefault();
    if (!newClassName.trim() || !newLessonTitle.trim()) return;
    await createTeachingLog({
      date: selectedDate,
      period: newPeriod,
      className: newClassName,
      folderId: newFolderId || teachingFolders[0]?.id || null,
      lessonTitle: newLessonTitle,
      stoppedAt: newStoppedAt,
      homework: newHomework,
      status: newStatus,
    });
    setNewLessonTitle("");
    setNewStoppedAt("");
    setNewHomework("");
    setIsAddLogOpen(false);
  }

  async function handleDuplicateToClass(source: TeachingLogEntry, e: FormEvent) {
    e.preventDefault();
    if (!copyTargetClass.trim()) return;
    await duplicateTeachingLogForClass(source, copyTargetClass.trim(), selectedDate);
    setCopyingLogId(null);
    setCopyTargetClass("");
  }

  async function handleAddChecklistItem(e: FormEvent) {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;
    await createHomeroomChecklistItem({
      periodType: checklistPeriod,
      title: newChecklistTitle,
    });
    setNewChecklistTitle("");
  }

  async function handleAddFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!fuStudentName.trim() || !fuNote.trim()) return;
    await createStudentFollowUp({
      date: selectedDate,
      studentName: fuStudentName,
      className: fuClassName || "Homeroom",
      category: fuCategory,
      note: fuNote,
      actionTaken: fuAction,
    });
    setFuStudentName("");
    setFuNote("");
    setFuAction("");
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Toolbar */}
      <header className="no-print flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            title="Open sidebar"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
          >
            <SidebarSimple size={18} weight="duotone" />
          </button>

          {isSidebarCollapsed && (
            <button
              type="button"
              onClick={onOpenSidebar}
              title="Expand sidebar (Ctrl+\)"
              className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
            >
              <SidebarSimple size={18} weight="duotone" />
            </button>
          )}

          <div className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--border-subtle)",
                color: "var(--accent-primary)",
              }}
            >
              <ChalkboardTeacher size={16} weight="duotone" />
            </span>
            <h1 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              Teaching &amp; Homeroom Hub
            </h1>
            <span className="hidden text-xs text-[var(--text-muted)] md:inline">
              • មជ្ឈមណ្ឌលគ្រូបង្រៀន
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Search notes & commands (Ctrl+K)"
            className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            <MagnifyingGlass size={14} weight="duotone" />
            <span>Search</span>
            <kbd className="rounded bg-[var(--bg-canvas)] px-1 py-0.5 text-[10px] text-[var(--text-muted)]">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onCreateDailyTeachingNote}
            title="Create Daily Teaching Journal note"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
          >
            <FilePlus size={14} weight="duotone" />
            <span className="hidden sm:inline">Daily Note</span>
          </button>

          <button
            type="button"
            onClick={onToggleAppearance}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            style={
              isAppearanceOpen
                ? {
                    borderColor: "var(--accent-primary)",
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent-primary)",
                  }
                : {
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-secondary)",
                  }
            }
          >
            <SlidersHorizontal size={14} weight="duotone" />
            <span className="hidden sm:inline">Appearance</span>
          </button>
        </div>
      </header>

      {/* Scrollable Dashboard Content */}
      <div
        className="flex-1 overflow-y-auto px-4 py-6 sm:px-8"
        style={{ fontFamily: "var(--font-note-body)" }}
      >
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Date Bar + Summary KPIs */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2
                className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
                style={{ fontFamily: "var(--font-note-heading)" }}
              >
                {selectedDate === todayISO
                  ? "Today's Teaching & Homeroom"
                  : formatReadableDate(selectedDate)}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {formatReadableDate(selectedDate)} • Track every class, lesson progress, and homeroom administration offline.
              </p>
            </div>

            {/* Date Navigator */}
            <div className="flex items-center gap-1.5 self-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 sm:self-auto">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateISO(d, -1))}
                title="Previous day"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <CaretLeft size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayISO)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium transition"
                style={
                  selectedDate === todayISO
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-primary)",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                Today
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Select teaching date"
                className="rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateISO(d, 1))}
                title="Next day"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <CaretRight size={15} weight="bold" />
              </button>
            </div>
          </div>

          {/* 3 KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setActiveTab("daily-log")}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[var(--border-strong)]"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  Classes on {selectedDate === todayISO ? "Today" : selectedDate}
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                  {taughtTodayCount}
                  <span className="text-sm font-medium text-[var(--text-muted)]">
                    {" "}
                    / {logsForSelectedDate.length} taught
                  </span>
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <BookOpenText size={20} weight="duotone" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("homeroom");
                setChecklistPeriod("daily");
              }}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[var(--border-strong)]"
            >
              <div className="min-w-0 flex-1 pr-3">
                <p className="text-[11px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  Daily Homeroom Checklist
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                  {dailyDoneCount}
                  <span className="text-sm font-medium text-[var(--text-muted)]">
                    {" "}
                    / {dailyChecklists.length} done
                  </span>
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <ListChecks size={20} weight="duotone" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("homeroom")}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-[var(--border-strong)]"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  Student Follow-Ups
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                  {openFollowUpsCount}
                  <span className="text-sm font-medium text-[var(--text-muted)]">
                    {" "}
                    open cases
                  </span>
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <UsersThree size={20} weight="duotone" />
              </span>
            </button>
          </div>

          {/* Primary 2-Tab Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("daily-log")}
                className="flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition"
                style={
                  activeTab === "daily-log"
                    ? {
                        backgroundColor: "var(--accent-primary)",
                        color: "#ffffff",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                <CalendarBlank size={15} weight="duotone" />
                <span>Daily Class &amp; Lesson Log</span>
                <span className="hidden opacity-85 sm:inline">
                  (កំណត់ត្រាបង្រៀន)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("homeroom")}
                className="flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition"
                style={
                  activeTab === "homeroom"
                    ? {
                        backgroundColor: "var(--accent-primary)",
                        color: "#ffffff",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                <Checks size={15} weight="duotone" />
                <span>Homeroom Administration</span>
                <span className="hidden opacity-85 sm:inline">
                  (រដ្ឋបាលថ្នាក់)
                </span>
              </button>
            </div>

            {activeTab === "daily-log" && (
              <button
                type="button"
                onClick={() => setIsAddLogOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: "var(--accent-primary)" }}
              >
                <Plus size={14} weight="bold" />
                <span>Log Class / កត់ត្រាថ្នាក់</span>
              </button>
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* TAB 1: DAILY CLASS & LESSON LOG                                 */}
          {/* ─────────────────────────────────────────────────────────────── */}
          {activeTab === "daily-log" && (
            <section className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLogScope("date")}
                    className="rounded-lg border px-2.5 py-1 text-xs font-medium transition"
                    style={
                      logScope === "date"
                        ? {
                            borderColor: "var(--accent-primary)",
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-primary)",
                          }
                        : {
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-secondary)",
                          }
                    }
                  >
                    Selected Date ({logsForSelectedDate.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogScope("all")}
                    className="rounded-lg border px-2.5 py-1 text-xs font-medium transition"
                    style={
                      logScope === "all"
                        ? {
                            borderColor: "var(--accent-primary)",
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-primary)",
                          }
                        : {
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-secondary)",
                          }
                    }
                  >
                    All Recent ({teachingLogs.length})
                  </button>
                </div>

                <select
                  value={folderFilter}
                  onChange={(e) => setFolderFilter(e.target.value)}
                  aria-label="Filter by subject or class folder"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                >
                  <option value="all">All Subjects / Classes</option>
                  {teachingFolders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add Class Lesson Form */}
              {isAddLogOpen && (
                <form
                  onSubmit={handleAddTeachingLog}
                  className="space-y-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                      New Class Entry — {selectedDate}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsAddLogOpen(false)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Class (ថ្នាក់) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                        placeholder="e.g. 8A, 9B"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Period (ម៉ោង)
                      </label>
                      <select
                        value={newPeriod}
                        onChange={(e) => setNewPeriod(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      >
                        {PERIOD_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Subject / Folder
                      </label>
                      <select
                        value={newFolderId}
                        onChange={(e) => setNewFolderId(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      >
                        <option value="">(None)</option>
                        {teachingFolders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Status (ស្ថានភាព)
                      </label>
                      <select
                        value={newStatus}
                        onChange={(e) =>
                          setNewStatus(e.target.value as TeachingLogStatus)
                        }
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      >
                        <option value="planned">Planned (គ្រោងបង្រៀន)</option>
                        <option value="taught">Taught (បានបង្រៀន)</option>
                        <option value="needs-review">
                          Needs Review (ត្រូវរំលឹក)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Lesson / Chapter (មេរៀន) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newLessonTitle}
                        onChange={(e) => setNewLessonTitle(e.target.value)}
                        placeholder="e.g. Ch 3: HTML Tables / តារាង"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Stopped At (ត្រឹមទំព័រ / ចំណុច)
                      </label>
                      <input
                        type="text"
                        value={newStoppedAt}
                        onChange={(e) => setNewStoppedAt(e.target.value)}
                        placeholder="e.g. Page 42, Ex 2"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        Homework (កិច្ចការផ្ទះ)
                      </label>
                      <input
                        type="text"
                        value={newHomework}
                        onChange={(e) => setNewHomework(e.target.value)}
                        placeholder="e.g. Worksheet #4"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                      style={{ backgroundColor: "var(--accent-primary)" }}
                    >
                      <Plus size={14} weight="bold" />
                      Save Class Log
                    </button>
                  </div>
                </form>
              )}

              {/* Log Entries List */}
              {visibleLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/40 px-6 py-12 text-center">
                  <ChalkboardTeacher
                    size={36}
                    weight="duotone"
                    className="mb-2 text-[var(--text-muted)]"
                  />
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    No classes logged for{" "}
                    {logScope === "date" ? selectedDate : "this filter"} yet
                  </p>
                  <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                    Log each class you teach today (e.g. 8A, 8B, 9A) to track
                    where you stopped, homework assigned, and link full lesson
                    notes.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddLogOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                    style={{ backgroundColor: "var(--accent-primary)" }}
                  >
                    <Plus size={14} weight="bold" />
                    Log First Class
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleLogs.map((entry) => {
                    const statusMeta = getStatusMeta(entry.status);
                    const linkedFolder = entry.folderId
                      ? folderNameById.get(entry.folderId)
                      : null;

                    return (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--border-strong)]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            {/* Class + Period Badge */}
                            <div className="flex shrink-0 flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-center">
                              <span className="text-sm font-bold text-[var(--text-primary)]">
                                {entry.className}
                              </span>
                              <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                                {entry.period}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                                  {entry.lessonTitle}
                                </h4>
                                {linkedFolder && (
                                  <span className="rounded-md bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                                    {linkedFolder.name}
                                  </span>
                                )}
                                {logScope === "all" && (
                                  <span className="text-[11px] text-[var(--text-muted)]">
                                    {entry.date}
                                  </span>
                                )}
                              </div>

                              {/* Inline-editable Stopped At & Homework */}
                              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <label className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-2.5 py-1 text-xs">
                                  <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)]">
                                    Stopped:
                                  </span>
                                  <input
                                    type="text"
                                    defaultValue={entry.stoppedAt}
                                    onBlur={(e) => {
                                      const val = e.target.value.trim();
                                      if (val !== entry.stoppedAt) {
                                        void updateTeachingLog(entry.id, {
                                          stoppedAt: val,
                                        });
                                      }
                                    }}
                                    placeholder="Page / slide..."
                                    className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/60"
                                  />
                                </label>

                                <label className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-2.5 py-1 text-xs">
                                  <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)]">
                                    Homework:
                                  </span>
                                  <input
                                    type="text"
                                    defaultValue={entry.homework}
                                    onBlur={(e) => {
                                      const val = e.target.value.trim();
                                      if (val !== entry.homework) {
                                        void updateTeachingLog(entry.id, {
                                          homework: val,
                                        });
                                      }
                                    }}
                                    placeholder="None / Exercise..."
                                    className="w-full bg-transparent text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/60"
                                  />
                                </label>
                              </div>
                            </div>
                          </div>

                          {/* Row Actions */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void updateTeachingLog(entry.id, {
                                  status: nextStatus(entry.status),
                                })
                              }
                              title="Click to cycle status (Planned → Taught → Needs Review)"
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85 ${statusMeta.className}`}
                            >
                              {statusMeta.label} • {statusMeta.khmer}
                            </button>

                            <button
                              type="button"
                              onClick={() => void onOpenOrCreateLessonNote(entry)}
                              title={
                                entry.noteId
                                  ? "Open linked lesson note"
                                  : "Create & open a linked lesson note"
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                            >
                              <FileText size={13} weight="duotone" />
                              <span>{entry.noteId ? "Open Note" : "Create Note"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCopyingLogId(
                                  copyingLogId === entry.id ? null : entry.id
                                );
                                setCopyTargetClass("");
                              }}
                              title="Copy this lesson to another class (e.g. 8B)"
                              className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                            >
                              <CopySimple size={15} weight="duotone" />
                            </button>

                            <button
                              type="button"
                              onClick={() => void deleteTeachingLog(entry.id)}
                              title="Delete class log"
                              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash size={15} weight="duotone" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Copy-to-Class Form */}
                        {copyingLogId === entry.id && (
                          <form
                            onSubmit={(e) => void handleDuplicateToClass(entry, e)}
                            className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                          >
                            <span className="text-xs text-[var(--text-secondary)]">
                              Copy lesson to class:
                            </span>
                            <input
                              type="text"
                              required
                              autoFocus
                              value={copyTargetClass}
                              onChange={(e) => setCopyTargetClass(e.target.value)}
                              placeholder="e.g. 8B"
                              className="w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                            />
                            <button
                              type="submit"
                              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                              style={{ backgroundColor: "var(--accent-primary)" }}
                            >
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => setCopyingLogId(null)}
                              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ─────────────────────────────────────────────────────────────── */}
          {/* TAB 2: HOMEROOM ADMINISTRATION & CHECKLISTS                     */}
          {/* ─────────────────────────────────────────────────────────────── */}
          {activeTab === "homeroom" && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Recurring Admin Checklists */}
              <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Homeroom Admin Checklists
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      បញ្ជីការងាររដ្ឋបាលគ្រូបន្ទុកថ្នាក់ (Reset anytime)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void resetHomeroomChecklistPeriod(checklistPeriod)}
                    title="Uncheck all items in this tab for a fresh cycle"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowCounterClockwise size={13} weight="duotone" />
                    Reset Tab
                  </button>
                </div>

                {/* Period Sub-Tabs */}
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                  {CHECKLIST_TABS.map((tab) => {
                    const isSelected = checklistPeriod === tab.id;
                    const count = homeroomChecklists.filter(
                      (c) => c.periodType === tab.id
                    ).length;
                    const done = homeroomChecklists.filter(
                      (c) => c.periodType === tab.id && c.isDone
                    ).length;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setChecklistPeriod(tab.id)}
                        className="flex flex-col items-center rounded-lg px-1.5 py-1.5 text-center transition"
                        style={
                          isSelected
                            ? {
                                backgroundColor: "var(--accent-soft)",
                                color: "var(--accent-primary)",
                              }
                            : { color: "var(--text-secondary)" }
                        }
                      >
                        <span className="text-xs font-semibold">{tab.label}</span>
                        <span className="text-[10px] opacity-80">
                          {done}/{count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      {CHECKLIST_TABS.find((t) => t.id === checklistPeriod)?.khmer}
                    </span>
                    <span>
                      {activeChecklistDone} of {activeChecklistItems.length} ({activeChecklistPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${activeChecklistPct}%`,
                        backgroundColor: "var(--accent-primary)",
                      }}
                    />
                  </div>
                </div>

                {/* Checklist Items */}
                <div className="space-y-1.5">
                  {activeChecklistItems.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 transition hover:border-[var(--border-strong)]"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleHomeroomChecklistItem(item)}
                        className="mt-0.5 shrink-0 text-[var(--text-muted)] transition hover:text-[var(--accent-primary)]"
                        aria-label={
                          item.isDone ? "Mark task incomplete" : "Mark task complete"
                        }
                      >
                        {item.isDone ? (
                          <CheckCircle
                            size={18}
                            weight="fill"
                            style={{ color: "var(--accent-primary)" }}
                          />
                        ) : (
                          <Circle size={18} weight="duotone" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleHomeroomChecklistItem(item)}
                        className={`flex-1 text-left text-xs leading-relaxed transition ${
                          item.isDone
                            ? "text-[var(--text-muted)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {item.title}
                      </button>

                      <button
                        type="button"
                        onClick={() => void deleteHomeroomChecklistItem(item.id)}
                        title="Delete task"
                        className="shrink-0 rounded-md p-1 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash size={14} weight="duotone" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Inline Add Task */}
                <form onSubmit={handleAddChecklistItem} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="Add checklist task — បន្ថែមការងារ..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                    style={{ backgroundColor: "var(--accent-primary)" }}
                  >
                    <Plus size={14} weight="bold" />
                    Add
                  </button>
                </form>
              </div>

              {/* Right Column: Student Follow-Up Log */}
              <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Student Follow-Up Log
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      តាមដានអវត្តមាន វិន័យ និងការទាក់ទងអាណាព្យាបាល
                    </p>
                  </div>

                  <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setFollowUpFilter("open")}
                      className="rounded-md px-2 py-1 text-[11px] font-medium transition"
                      style={
                        followUpFilter === "open"
                          ? {
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent-primary)",
                            }
                          : { color: "var(--text-secondary)" }
                      }
                    >
                      Open ({openFollowUpsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFollowUpFilter("all")}
                      className="rounded-md px-2 py-1 text-[11px] font-medium transition"
                      style={
                        followUpFilter === "all"
                          ? {
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent-primary)",
                            }
                          : { color: "var(--text-secondary)" }
                      }
                    >
                      All ({studentFollowUps.length})
                    </button>
                  </div>
                </div>

                {/* Quick Add Student Follow-Up Form */}
                <form
                  onSubmit={handleAddFollowUp}
                  className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={fuStudentName}
                      onChange={(e) => setFuStudentName(e.target.value)}
                      placeholder="Student Name / ឈ្មោះសិស្ស *"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] sm:col-span-1"
                    />
                    <input
                      type="text"
                      value={fuClassName}
                      onChange={(e) => setFuClassName(e.target.value)}
                      placeholder="Class (e.g. 8A)"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                    <select
                      value={fuCategory}
                      onChange={(e) =>
                        setFuCategory(e.target.value as StudentFollowUpCategory)
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    >
                      {FOLLOWUP_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label} ({c.khmer})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={fuNote}
                      onChange={(e) => setFuNote(e.target.value)}
                      placeholder="Note / Observation (កំណត់សម្គាល់) *"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                    <input
                      type="text"
                      value={fuAction}
                      onChange={(e) => setFuAction(e.target.value)}
                      placeholder="Action taken (វិធានការ)"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                      style={{ backgroundColor: "var(--accent-primary)" }}
                    >
                      <Plus size={13} weight="bold" />
                      Log Follow-Up
                    </button>
                  </div>
                </form>

                {/* Follow-Up Cards */}
                {visibleFollowUps.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] py-8 text-center text-xs text-[var(--text-muted)]">
                    <UserCircleCheck
                      size={28}
                      weight="duotone"
                      className="mb-1.5 opacity-70"
                    />
                    <span>No {followUpFilter === "open" ? "open " : ""}student follow-ups.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleFollowUps.map((item) => {
                      const catMeta =
                        FOLLOWUP_CATEGORIES.find((c) => c.id === item.category) ??
                        FOLLOWUP_CATEGORIES[0];

                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 transition ${
                            item.resolved ? "opacity-65" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-[var(--text-primary)]">
                                  {item.studentName}
                                </span>
                                <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {item.className}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${catMeta.badgeClass}`}
                                >
                                  {catMeta.label}
                                </span>
                                <span className="text-[10px] text-[var(--text-muted)]">
                                  {item.date}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs text-[var(--text-primary)]">
                                {item.note}
                              </p>
                              {item.actionTaken && (
                                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                                  Action: {item.actionTaken}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => void deleteStudentFollowUp(item.id)}
                              title="Delete follow-up"
                              className="rounded-md p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash size={14} weight="duotone" />
                            </button>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                void updateStudentFollowUp(item.id, {
                                  parentContacted: !item.parentContacted,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                                item.parentContacted
                                  ? "border-blue-500/35 bg-blue-500/15 text-blue-400"
                                  : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <PhoneCall size={12} weight="duotone" />
                              {item.parentContacted
                                ? "Parent Contacted"
                                : "Mark Parent Contacted"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void updateStudentFollowUp(item.id, {
                                  resolved: !item.resolved,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                                item.resolved
                                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-400"
                                  : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              {item.resolved ? (
                                <CheckCircle size={12} weight="fill" />
                              ) : (
                                <WarningCircle size={12} weight="duotone" />
                              )}
                              {item.resolved ? "Resolved / ដោះស្រាយរួច" : "Mark Resolved"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
