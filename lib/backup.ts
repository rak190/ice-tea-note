import { db } from "@/lib/db";
import { applySettingsToDocument, normalizeSettings } from "@/lib/typography";
import type { AppSettings, Folder, Note } from "@/types";

export interface WorkspaceBackupPayload {
  app: "ICE-TEA Note";
  schemaVersion: 2;
  exportedAt: string;
  folders: Folder[];
  notes: Note[];
  settings: AppSettings;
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
}> {
  const [folders, notes, rawSettings] = await Promise.all([
    db.folders.toArray(),
    db.notes.toArray(),
    db.settings.get("default"),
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
    schemaVersion: 2,
    exportedAt: now.toISOString(),
    folders: folders.map((f) => ({
      ...f,
      workspace: f.workspace ?? "university",
    })),
    notes,
    settings,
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

  return {
    app: "ICE-TEA Note",
    schemaVersion: 2,
    exportedAt:
      typeof record.exportedAt === "string"
        ? record.exportedAt
        : new Date().toISOString(),
    folders: normalizedFolders,
    notes: record.notes as Note[],
    settings,
  };
}

export async function restoreWorkspaceBackup(
  backup: WorkspaceBackupPayload
): Promise<string | null> {
  const normalizedSettings = normalizeSettings(
    backup.settings as unknown as Partial<Record<keyof AppSettings, unknown>>
  );

  await db.transaction("rw", db.folders, db.notes, db.settings, async () => {
    await Promise.all([
      db.folders.clear(),
      db.notes.clear(),
      db.settings.clear(),
    ]);

    if (backup.folders.length > 0) {
      await db.folders.bulkPut(backup.folders);
    }
    if (backup.notes.length > 0) {
      await db.notes.bulkPut(backup.notes);
    }
    await db.settings.put(normalizedSettings);
  });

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
