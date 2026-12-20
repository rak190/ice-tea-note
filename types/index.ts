export type FolderType = "semester" | "subject";
export type WorkspaceId = "university" | "teaching";

export interface Folder {
  id: string;
  name: string;
  type: FolderType;
  parentId: string | null;
  workspace: WorkspaceId;
  color: string;
  icon: string;
  createdAt: number;
}

/**
 * Non-recursive structural wrapper around TipTap/ProseMirror JSONContent
 * so Dexie 4's EntityTable KeyPaths mapped type never overflows while
 * storing arbitrary nested TipTap block/mark trees + cached plainText.
 */
export interface NoteContentDoc {
  type: "doc";
  plainText?: string;
  content?: Array<Record<string, unknown>>;
}

export interface Note {
  id: string;
  title: string;
  folderId: string;
  contentJSON: NoteContentDoc | string;
  tags: string[];
  isPinned: boolean;
  updatedAt: number;
  createdAt: number;
}

export type ImageAlign = "left" | "center" | "right";

export interface StoredImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

export type TeachingLogStatus = "planned" | "taught" | "needs-review";

export interface TeachingLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  period: string; // e.g., "P1", "P2", "Morning"
  className: string; // e.g., "8A", "8B", "9C"
  folderId: string | null; // Linked Teaching subject/class folder
  lessonTitle: string;
  stoppedAt: string; // Page / slide / exercise stopped at
  homework: string;
  status: TeachingLogStatus;
  notes: string;
  noteId: string | null; // Linked full TipTap lesson note
  createdAt: number;
  updatedAt: number;
}

export type ChecklistPeriod = "daily" | "weekly" | "monthly" | "term";

export interface HomeroomChecklistItem {
  id: string;
  periodType: ChecklistPeriod;
  title: string;
  isDone: boolean;
  lastCompletedDate: string | null;
  sortOrder: number;
  createdAt: number;
}

export type StudentFollowUpCategory =
  | "absent-late"
  | "behavior"
  | "academic"
  | "health-other";

export interface StudentFollowUp {
  id: string;
  date: string; // YYYY-MM-DD
  studentName: string;
  className: string;
  category: StudentFollowUpCategory;
  note: string;
  parentContacted: boolean;
  actionTaken: string;
  resolved: boolean;
  createdAt: number;
  updatedAt: number;
}

export type ThemeId =
  | "notion-dark"
  | "paper-light"
  | "tokyo-night"
  | "nord"
  | "catppuccin-mocha"
  | "warm-sepia";

export type AccentId =
  | "blue"
  | "emerald"
  | "violet"
  | "amber"
  | "rose"
  | "cyan";

export type ContentWidthMode = "focused" | "standard" | "full";

export interface AppSettings {
  id: string;
  activeWorkspace: WorkspaceId;
  theme: ThemeId;
  accentColor: AccentId;
  latinFont: string;
  khmerFont: string;
  khmerHeadingFont: string;
  codeFont: string;
  fontSize: number;
  lineHeight: number;
  contentWidth: ContentWidthMode;
}
