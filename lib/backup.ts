import { db } from "@/lib/db";
import { clearImageCache } from "@/lib/images";
import { applySettingsToDocument, normalizeSettings } from "@/lib/typography";
import type {
  AppSettings,
  Folder,
  HomeroomChecklistItem,
  Note,
  StoredImage,
  StudentFollowUp,
  TeachingLogEntry,
} from "@/types";

export interface WorkspaceBackupPayload {
  app: "ICE-TEA Note";
  schemaVersion: 2 | 3 | 4;
  exportedAt: string;
  folders: Folder[];
  notes: Note[];
  settings: AppSettings;
  images?: StoredImage[];
  teachingLogs?: TeachingLogEntry[];
  homeroomChecklists?: HomeroomChecklistItem[];
  studentFollowUps?: StudentFollowUp[];
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(raw: string, fallback = "icetea-note"): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 72);
  return cleaned || fallback;
}

export async function exportWorkspaceBackup(): Promise<{
  filename: string;
  foldersCount: number;
  notesCount: number;
  imagesCount: number;
}> {
  const [
    folders,
    notes,
    rawSettings,
    images,
    teachingLogs,
    homeroomChecklists,
    studentFollowUps,
  ] = await Promise.all([
    db.folders.toArray(),
    db.notes.toArray(),
    db.settings.get("default"),
    db.images.toArray(),
    db.teachingLogs.toArray(),
    db.homeroomChecklists.toArray(),
    db.studentFollowUps.toArray(),
  ]);

  const settings = normalizeSettings(
    rawSettings as unknown as Partial<Record<keyof AppSettings, unknown>>
  );

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}`;

  const payload: WorkspaceBackupPayload = {
    app: "ICE-TEA Note",
    schemaVersion: 4,
    exportedAt: now.toISOString(),
    folders: folders.map((f) => ({
      ...f,
      workspace: f.workspace ?? "university",
    })),
    notes,
    settings,
    images,
    teachingLogs,
    homeroomChecklists,
    studentFollowUps,
  };

  const filename = `icetea-note-backup-${dateStamp}.json`;
  downloadTextFile(
    filename,
    JSON.stringify(payload, null, 2),
    "application/json;charset=utf-8"
  );

  return {
    filename,
    foldersCount: folders.length,
    notesCount: notes.length,
    imagesCount: images.length,
  };
}

export function parseWorkspaceBackupFile(
  rawText: string
): WorkspaceBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Invalid JSON file. Please select an ICE-TEA Note backup.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid backup format.");
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.folders) || !Array.isArray(record.notes)) {
    throw new Error(
      "Backup file is missing required 'folders' or 'notes' arrays."
    );
  }

  const settings = normalizeSettings(
    (record.settings ?? null) as Partial<Record<keyof AppSettings, unknown>> | null
  );

  const normalizedFolders: Folder[] = (record.folders as Partial<Folder>[]).map(
    (f) => ({
      id: String(f.id ?? ""),
      name: String(f.name ?? "Untitled"),
      type: f.type === "semester" ? "semester" : "subject",
      parentId: f.parentId ?? null,
      workspace: f.workspace === "teaching" ? "teaching" : "university",
      color: typeof f.color === "string" ? f.color : "#6366f1",
      icon: typeof f.icon === "string" ? f.icon : "book-open",
      createdAt: typeof f.createdAt === "number" ? f.createdAt : Date.now(),
    })
  );

  const normalizedImages: StoredImage[] = Array.isArray(record.images)
    ? (record.images as Partial<StoredImage>[])
        .filter(
          (img) =>
            typeof img?.id === "string" &&
            typeof img?.dataUrl === "string" &&
            img.id.length > 0
        )
        .map((img) => ({
          id: String(img.id),
          name: typeof img.name === "string" ? img.name : "image",
          mimeType:
            typeof img.mimeType === "string" ? img.mimeType : "image/webp",
          dataUrl: String(img.dataUrl),
          width: typeof img.width === "number" ? img.width : 0,
          height: typeof img.height === "number" ? img.height : 0,
          sizeBytes: typeof img.sizeBytes === "number" ? img.sizeBytes : 0,
          createdAt:
            typeof img.createdAt === "number" ? img.createdAt : Date.now(),
        }))
    : [];

  return {
    app: "ICE-TEA Note",
    schemaVersion: 4,
    exportedAt:
      typeof record.exportedAt === "string"
        ? record.exportedAt
        : new Date().toISOString(),
    folders: normalizedFolders,
    notes: record.notes as Note[],
    settings,
    images: normalizedImages,
    teachingLogs: Array.isArray(record.teachingLogs)
      ? (record.teachingLogs as TeachingLogEntry[])
      : [],
    homeroomChecklists: Array.isArray(record.homeroomChecklists)
      ? (record.homeroomChecklists as HomeroomChecklistItem[])
      : [],
    studentFollowUps: Array.isArray(record.studentFollowUps)
      ? (record.studentFollowUps as StudentFollowUp[])
      : [],
  };
}

export async function restoreWorkspaceBackup(
  backup: WorkspaceBackupPayload
): Promise<string | null> {
  const normalizedSettings = normalizeSettings(
    backup.settings as unknown as Partial<Record<keyof AppSettings, unknown>>
  );
  const imagesToRestore = backup.images ?? [];
  const teachingLogsToRestore = backup.teachingLogs ?? [];
  const checklistsToRestore = backup.homeroomChecklists ?? [];
  const followUpsToRestore = backup.studentFollowUps ?? [];

  await db.transaction(
    "rw",
    [
      db.folders,
      db.notes,
      db.settings,
      db.images,
      db.teachingLogs,
      db.homeroomChecklists,
      db.studentFollowUps,
    ],
    async () => {
      await Promise.all([
        db.folders.clear(),
        db.notes.clear(),
        db.settings.clear(),
        db.images.clear(),
        db.teachingLogs.clear(),
        db.homeroomChecklists.clear(),
        db.studentFollowUps.clear(),
      ]);

      if (backup.folders.length > 0) {
        await db.folders.bulkPut(backup.folders);
      }
      if (backup.notes.length > 0) {
        await db.notes.bulkPut(backup.notes);
      }
      if (imagesToRestore.length > 0) {
        await db.images.bulkPut(imagesToRestore);
      }
      if (teachingLogsToRestore.length > 0) {
        await db.teachingLogs.bulkPut(teachingLogsToRestore);
      }
      if (checklistsToRestore.length > 0) {
        await db.homeroomChecklists.bulkPut(checklistsToRestore);
      }
      if (followUpsToRestore.length > 0) {
        await db.studentFollowUps.bulkPut(followUpsToRestore);
      }
      await db.settings.put(normalizedSettings);
    }
  );

  clearImageCache();
  applySettingsToDocument(normalizedSettings);

  const sortedNotes = [...backup.notes].sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
  return sortedNotes[0]?.id ?? null;
}

export function extractTitleFromMarkdown(
  markdown: string,
  filename: string
): { title: string; bodyMarkdown: string } {
  const lines = markdown.split(/\r?\n/);
  const firstNonEmptyIdx = lines.findIndex((line) => line.trim().length > 0);
  if (firstNonEmptyIdx !== -1) {
    const match = lines[firstNonEmptyIdx].match(/^#\s+(.+)$/);
    if (match) {
      const title = match[1].trim();
      const remaining = [
        ...lines.slice(0, firstNonEmptyIdx),
        ...lines.slice(firstNonEmptyIdx + 1),
      ]
        .join("\n")
        .trimStart();
      return { title, bodyMarkdown: remaining };
    }
  }

  const fallbackTitle = filename.replace(/\.(md|markdown|txt)$/i, "");
  return { title: fallbackTitle || "Imported Note", bodyMarkdown: markdown };
}
