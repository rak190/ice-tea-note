"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  CaretDown,
  Check,
  Export,
  FileArrowDown,
  FileArrowUp,
  Printer,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  exportWorkspaceBackup,
  parseWorkspaceBackupFile,
  restoreWorkspaceBackup,
  type WorkspaceBackupPayload,
} from "@/lib/backup";

interface ExportBackupMenuProps {
  hasActiveNote: boolean;
  onExportMarkdown: () => void;
  onImportMarkdown: (filename: string, content: string) => Promise<void>;
  onBackupRestored: (nextNoteId: string | null) => void;
}

export function ExportBackupMenu({
  hasActiveNote,
  onExportMarkdown,
  onImportMarkdown,
  onBackupRestored,
}: ExportBackupMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] =
    useState<WorkspaceBackupPayload | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const mdInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  function flashStatus(msg: string) {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2600);
  }

  async function handleExportFullBackup() {
    setIsOpen(false);
    const result = await exportWorkspaceBackup();
    flashStatus(`Exported ${result.notesCount} notes`);
  }

  async function handleMarkdownFileSelected(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const text = await file.text();
    await onImportMarkdown(file.name, text);
    setIsOpen(false);
    flashStatus("Imported Markdown");
  }

  async function handleBackupFileSelected(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setIsOpen(false);

    try {
      const text = await file.text();
      const parsed = parseWorkspaceBackupFile(text);
      setBackupError(null);
      setPendingBackup(parsed);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Failed to parse backup file."
      );
    }
  }

  async function confirmRestoreBackup() {
    if (!pendingBackup) return;
    const nextNoteId = await restoreWorkspaceBackup(pendingBackup);
    setPendingBackup(null);
    onBackupRestored(nextNoteId);
    flashStatus("Workspace restored");
  }

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
        >
          {statusMessage ? (
            <>
              <Check size={14} weight="bold" className="text-emerald-500" />
              <span className="text-emerald-500">{statusMessage}</span>
            </>
          ) : (
            <>
              <Export
                size={15}
                weight="duotone"
                style={{ color: "var(--accent-primary)" }}
              />
              <span className="hidden sm:inline">Export</span>
              <CaretDown
                size={11}
                weight="bold"
                className="text-[var(--text-muted)]"
              />
            </>
          )}
        </button>

        {isOpen && (
          <div
            role="menu"
            className="absolute top-full right-0 z-50 mt-1.5 w-66 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-1.5 text-xs text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
          >
            <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Current Note
            </div>
            <button
              type="button"
              role="menuitem"
              disabled={!hasActiveNote}
              onClick={() => {
                setIsOpen(false);
                setTimeout(() => window.print(), 80);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)] disabled:opacity-40"
            >
              <Printer
                size={16}
                weight="duotone"
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
              />
              <div>
                <div className="font-medium">Export to PDF (Print)</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  A4 print-ready with Khmer fonts &amp; SVG
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!hasActiveNote}
              onClick={() => {
                setIsOpen(false);
                onExportMarkdown();
                flashStatus("Markdown exported");
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)] disabled:opacity-40"
            >
              <FileArrowDown
                size={16}
                weight="duotone"
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
              />
              <div>
                <div className="font-medium">Export Markdown (.md)</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  Portable Notion/GitHub Markdown
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => mdInputRef.current?.click()}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)]"
            >
              <FileArrowUp
                size={16}
                weight="duotone"
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
              />
              <div>
                <div className="font-medium">Import Markdown (.md)</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  Create a new note from a .md file
                </div>
              </div>
            </button>

            <hr className="my-1.5 border-[var(--border-subtle)]" />

            <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Full Workspace Backup
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => void handleExportFullBackup()}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)]"
            >
              <Archive
                size={16}
                weight="duotone"
                className="shrink-0 text-emerald-500"
              />
              <div>
                <div className="font-medium">Export Full Backup (.json)</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  All folders, notes, and settings
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => jsonInputRef.current?.click()}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-hover)]"
            >
              <UploadSimple
                size={16}
                weight="duotone"
                className="shrink-0 text-amber-500"
              />
              <div>
                <div className="font-medium">Import Backup (.json)</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  Restore workspace from backup file
                </div>
              </div>
            </button>
          </div>
        )}

        <input
          ref={mdInputRef}
          type="file"
          accept=".md,.markdown,text/markdown,text/plain"
          className="hidden"
          onChange={(e) => void handleMarkdownFileSelected(e)}
        />
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void handleBackupFileSelected(e)}
        />
      </div>

      {/* Backup Restore Confirmation Dialog */}
      {(pendingBackup || backupError) && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => {
            setPendingBackup(null);
            setBackupError(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Restore Workspace Backup"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-5 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WarningCircle
                  size={18}
                  weight="duotone"
                  className="text-amber-500"
                />
                <h2 className="text-sm font-semibold">
                  {backupError
                    ? "Invalid Backup File"
                    : "Restore Workspace Backup?"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingBackup(null);
                  setBackupError(null);
                }}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X size={16} weight="duotone" />
              </button>
            </div>

            {backupError ? (
              <p className="text-xs text-rose-500">{backupError}</p>
            ) : (
              pendingBackup && (
                <div className="space-y-3 text-xs text-[var(--text-secondary)]">
                  <p>
                    Restoring this backup will replace your current local
                    folders, notes, and appearance settings with the contents of
                    the backup file.
                  </p>
                  <div className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                    <div>
                      <span className="text-[var(--text-muted)]">Folders:</span>{" "}
                      <strong className="text-[var(--text-primary)]">
                        {pendingBackup.folders.length}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Notes:</span>{" "}
                      <strong className="text-[var(--text-primary)]">
                        {pendingBackup.notes.length}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">
                        Exported:
                      </span>{" "}
                      <strong className="text-[var(--text-primary)]">
                        {new Date(pendingBackup.exportedAt).toLocaleString()}
                      </strong>
                    </div>
                  </div>
                </div>
              )
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingBackup(null);
                  setBackupError(null);
                }}
                className="rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              {!backupError && pendingBackup && (
                <button
                  type="button"
                  onClick={() => void confirmRestoreBackup()}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-500"
                >
                  Restore Backup
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
