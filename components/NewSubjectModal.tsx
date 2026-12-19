"use client";

import { useEffect, useState } from "react";
import { Check, X } from "@phosphor-icons/react";
import type { Folder, FolderType, WorkspaceId } from "@/types";
import {
  FolderIcon,
  FolderIconBadge,
  SUBJECT_COLOR_OPTIONS,
  SUBJECT_ICON_OPTIONS,
} from "@/components/FolderIcon";

interface NewSubjectModalProps {
  isOpen: boolean;
  activeWorkspace: WorkspaceId;
  initialMode?: FolderType;
  defaultSemesterId?: string | null;
  semesters: Folder[];
  onClose: () => void;
  onCreateSubject: (params: {
    name: string;
    parentId: string;
    color: string;
    icon: string;
  }) => Promise<void>;
  onCreateSemester: (params: { name: string; color: string }) => Promise<void>;
}

export function NewSubjectModal(props: NewSubjectModalProps) {
  if (!props.isOpen) return null;
  return <NewSubjectModalContent {...props} />;
}

function NewSubjectModalContent({
  activeWorkspace,
  initialMode = "subject",
  defaultSemesterId,
  semesters,
  onClose,
  onCreateSubject,
  onCreateSemester,
}: NewSubjectModalProps) {
  const isTeaching = activeWorkspace === "teaching";
  const childLabel = isTeaching ? "Grade / Class" : "Subject";
  const parentLabel = isTeaching ? "Term / Year" : "Semester";
  const effectiveMode: FolderType =
    semesters.length === 0 ? "semester" : initialMode;

  const [mode, setMode] = useState<FolderType>(effectiveMode);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string>(
    defaultSemesterId ?? semesters[0]?.id ?? ""
  );
  const [color, setColor] = useState<string>(
    initialMode === "semester" ? "#3b82f6" : SUBJECT_COLOR_OPTIONS[2].value
  );
  const [icon, setIcon] = useState<string>(
    isTeaching ? "Chalkboard" : "Code"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    try {
      if (mode === "semester") {
        await onCreateSemester({ name: trimmed, color });
      } else {
        const targetSemester = parentId || semesters[0]?.id;
        if (!targetSemester) return;
        await onCreateSubject({
          name: trimmed,
          parentId: targetSemester,
          color,
          icon,
        });
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-folder-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-5 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <FolderIconBadge
              iconName={
                mode === "semester"
                  ? isTeaching
                    ? "ChalkboardTeacher"
                    : "GraduationCap"
                  : icon
              }
              color={color}
              size="md"
            />
            <div>
              <h2
                id="new-folder-modal-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                {mode === "subject"
                  ? `Create New ${childLabel}`
                  : `Create New ${parentLabel}`}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {isTeaching
                  ? "Organize your lesson plans, homeroom logs, and class notes"
                  : "Organize your bilingual study notes by semester and course"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            aria-label="Close modal"
          >
            <X size={16} weight="duotone" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1">
          <button
            type="button"
            disabled={semesters.length === 0}
            onClick={() => setMode("subject")}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === "subject"
                ? "text-white shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
            }`}
            style={
              mode === "subject"
                ? { backgroundColor: "var(--accent-primary)" }
                : undefined
            }
          >
            {isTeaching ? "Grade / Class (ថ្នាក់)" : "Subject (មុខវិជ្ជា)"}
          </button>
          <button
            type="button"
            onClick={() => setMode("semester")}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === "semester"
                ? "text-white shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            style={
              mode === "semester"
                ? { backgroundColor: "var(--accent-primary)" }
                : undefined
            }
          >
            {isTeaching ? "Term / Year (ឆ្នាំសិក្សា)" : "Semester (ឆមាស)"}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "subject" && (
            <div>
              <label
                htmlFor="semester-select"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                {parentLabel}
              </label>
              <select
                id="semester-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-primary)]"
              >
                {semesters.map((sem) => (
                  <option key={sem.id} value={sem.id}>
                    {sem.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="folder-name-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {mode === "subject" ? `${childLabel} Name` : `${parentLabel} Name`}
            </label>
            <input
              id="folder-name-input"
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                mode === "subject"
                  ? isTeaching
                    ? "e.g. Grade 10 ICT / ថ្នាក់ទី ១០"
                    : "e.g. Database Systems / ប្រព័ន្ធទិន្នន័យ"
                  : isTeaching
                    ? "e.g. 2026–2027"
                    : "e.g. Year 2 - Semester 2"
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Badge Color
            </span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLOR_OPTIONS.map((swatch) => {
                const selected = color === swatch.value;
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() => setColor(swatch.value)}
                    title={swatch.label}
                    aria-label={swatch.label}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:scale-105 ${
                      selected
                        ? "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-elevated)]"
                        : "opacity-85 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  >
                    {selected && <Check size={13} weight="bold" />}
                  </button>
                );
              })}
            </div>
          </div>

          {mode === "subject" && (
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                2D Course Icon (16 curated)
              </span>
              <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                {SUBJECT_ICON_OPTIONS.map((opt) => {
                  const selected = icon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      onClick={() => setIcon(opt.id)}
                      className="flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center transition hover:bg-[var(--bg-hover)]"
                      style={
                        selected
                          ? {
                              borderColor: `${color}66`,
                              backgroundColor: `${color}1e`,
                              color: "var(--text-primary)",
                            }
                          : {
                              borderColor: "var(--border-subtle)",
                              backgroundColor: "var(--bg-input)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      <FolderIcon
                        iconName={opt.id}
                        size={18}
                        weight="duotone"
                        style={{ color: selected ? color : undefined }}
                      />
                      <span className="w-full truncate text-[9.5px] text-[var(--text-muted)]">
                        {opt.label.split(" /")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              className="rounded-xl px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: "var(--accent-primary)" }}
            >
              {mode === "subject"
                ? `Create ${childLabel}`
                : `Create ${parentLabel}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
