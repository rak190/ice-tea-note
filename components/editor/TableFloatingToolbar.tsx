"use client";

import type { Editor } from "@tiptap/core";
import { Columns, Rows, Table, Trash } from "@phosphor-icons/react";

interface TableFloatingToolbarProps {
  editor: Editor;
}

export function TableFloatingToolbar({ editor }: TableFloatingToolbarProps) {
  if (!editor.isActive("table")) return null;

  return (
    <div
      className="no-print mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] shadow-xs"
      onMouseDown={(e) => e.preventDefault()}
    >
      <span className="mr-1 inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
        <Table size={14} weight="duotone" style={{ color: "var(--accent-primary)" }} />
        <span>Table:</span>
      </span>
      <button
        type="button"
        onClick={() => editor.chain().focus().addColumnAfter().run()}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <Columns size={13} weight="duotone" />
        <span>+ Col</span>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().deleteColumn().run()}
        className="rounded-md px-2 py-1 transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        - Col
      </button>
      <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
      <button
        type="button"
        onClick={() => editor.chain().focus().addRowAfter().run()}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <Rows size={13} weight="duotone" />
        <span>+ Row</span>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().deleteRow().run()}
        className="rounded-md px-2 py-1 transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        - Row
      </button>
      <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
      <button
        type="button"
        onClick={() => editor.chain().focus().deleteTable().run()}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-rose-500 transition hover:bg-rose-500/15"
      >
        <Trash size={13} weight="duotone" />
        <span>Delete Table</span>
      </button>
    </div>
  );
}
