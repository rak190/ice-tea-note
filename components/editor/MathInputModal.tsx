"use client";

import { useEffect, useMemo, useState } from "react";
import katex from "katex";
import { MathOperations, Trash, X } from "@phosphor-icons/react";

export interface MathModalState {
  mode: "inline" | "block";
  initialLatex: string;
  pos: number | null;
}

interface MathInputModalProps {
  modal: MathModalState | null;
  onClose: () => void;
  onSubmit: (latex: string, mode: "inline" | "block", pos: number | null) => void;
  onDelete?: (mode: "inline" | "block", pos: number) => void;
}

const MATH_PRESETS = [
  { label: "O(n log n)", latex: "O(n \\log n)" },
  { label: "Sum", latex: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}" },
  { label: "Master Thm", latex: "T(n) = aT\\left(\\frac{n}{b}\\right) + f(n)" },
  { label: "Bayes", latex: "P(A \\mid B) = \\frac{P(B \\mid A)P(A)}{P(B)}" },
] as const;

export function MathInputModal({
  modal,
  onClose,
  onSubmit,
  onDelete,
}: MathInputModalProps) {
  if (!modal) return null;
  return (
    <MathInputModalContent
      key={`${modal.mode}-${modal.pos ?? "new"}-${modal.initialLatex}`}
      modal={modal}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}

function MathInputModalContent({
  modal,
  onClose,
  onSubmit,
  onDelete,
}: {
  modal: MathModalState;
  onClose: () => void;
  onSubmit: (latex: string, mode: "inline" | "block", pos: number | null) => void;
  onDelete?: (mode: "inline" | "block", pos: number) => void;
}) {
  const [latex, setLatex] = useState(modal.initialLatex);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const previewHtml = useMemo(() => {
    const trimmed = latex.trim();
    if (!trimmed) return "";
    try {
      return katex.renderToString(trimmed, {
        displayMode: modal.mode === "block",
        throwOnError: false,
      });
    } catch {
      return "";
    }
  }, [latex, modal.mode]);

  function handleSave(event?: React.FormEvent) {
    event?.preventDefault();
    const trimmed = latex.trim();
    if (!trimmed) return;
    onSubmit(trimmed, modal.mode, modal.pos);
    onClose();
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="math-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-5 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent-border)",
                color: "var(--accent-primary)",
              }}
            >
              <MathOperations size={16} weight="duotone" />
            </span>
            <h2
              id="math-modal-title"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              {modal.pos !== null ? "Edit" : "Insert"}{" "}
              {modal.mode === "block"
                ? "Block Math Equation (KaTeX)"
                : "Inline Math Formula (KaTeX)"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close math dialog"
            className="rounded-lg p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={16} weight="duotone" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          {/* Quick IT Formula Chips */}
          <div className="flex flex-wrap gap-1.5">
            {MATH_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setLatex(preset.latex)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* LaTeX Input */}
          <div>
            <label
              htmlFor="katex-latex-input"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              LaTeX Expression
            </label>
            <textarea
              id="katex-latex-input"
              autoFocus
              rows={modal.mode === "block" ? 3 : 2}
              value={latex}
              onChange={(e) => setLatex(e.target.value)}
              onKeyDown={(e) => {
                if (
                  (e.key === "Enter" && modal.mode === "inline" && !e.shiftKey) ||
                  (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                ) {
                  e.preventDefault();
                  handleSave();
                }
              }}
              placeholder="e.g. O(n \log n) or \sum_{i=1}^{n} i = \frac{n(n+1)}{2}"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-primary)]"
              style={{ fontFamily: "var(--font-code)" }}
            />
          </div>

          {/* Live KaTeX Preview */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-center">
            <div className="mb-1 text-left text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Live KaTeX Preview
            </div>
            {previewHtml ? (
              <div
                className="py-1 text-[var(--text-primary)]"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                Type a LaTeX expression above to preview...
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            {modal.pos !== null && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(modal.mode, modal.pos!);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-500 transition hover:bg-rose-500/15"
              >
                <Trash size={14} weight="duotone" />
                <span>Delete Formula</span>
              </button>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">
                Tip: Type <code className="font-mono">$O(n)$</code> inline anytime
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!latex.trim()}
                className="rounded-xl px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:opacity-92 disabled:opacity-45"
                style={{ backgroundColor: "var(--accent-primary)" }}
              >
                {modal.pos !== null ? "Update Formula" : "Insert Formula"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
