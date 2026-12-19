"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  CaretDown,
  Code,
  Highlighter,
  Palette,
  TextB,
  TextItalic,
  TextStrikethrough,
  TextUnderline,
} from "@phosphor-icons/react";

interface EditorBubbleMenuProps {
  editor: Editor;
}

const TEXT_COLOR_SWATCHES = [
  { label: "Default", value: null, preview: "var(--text-primary)" },
  { label: "Blue", value: "#3b82f6", preview: "#3b82f6" },
  { label: "Emerald", value: "#10b981", preview: "#10b981" },
  { label: "Violet", value: "#8b5cf6", preview: "#8b5cf6" },
  { label: "Amber", value: "#f59e0b", preview: "#f59e0b" },
  { label: "Rose", value: "#f43f5e", preview: "#f43f5e" },
  { label: "Cyan", value: "#06b6d4", preview: "#06b6d4" },
] as const;

const HIGHLIGHT_SWATCHES = [
  { label: "None", value: null, preview: "transparent" },
  { label: "Yellow", value: "rgba(250, 204, 21, 0.32)", preview: "#facc15" },
  { label: "Green", value: "rgba(52, 211, 153, 0.28)", preview: "#34d399" },
  { label: "Blue", value: "rgba(96, 165, 250, 0.28)", preview: "#60a5fa" },
  { label: "Purple", value: "rgba(167, 139, 250, 0.30)", preview: "#a78bfa" },
  { label: "Pink", value: "rgba(244, 114, 182, 0.28)", preview: "#f472b6" },
  { label: "Orange", value: "rgba(251, 146, 60, 0.30)", preview: "#fb923c" },
] as const;

type OpenSubmenu = "heading" | "highlight" | "color" | null;

const BUBBLE_MENU_OPTIONS = {
  placement: "top" as const,
  offset: 8,
};

function shouldShowBubbleMenu({
  editor: ed,
  state,
}: {
  editor: Editor;
  state: EditorState;
}): boolean {
  if (state.selection.empty) return false;
  if (
    ed.isActive("codeBlock") ||
    ed.isActive("mermaidBlock") ||
    ed.isActive("inlineMath") ||
    ed.isActive("blockMath")
  ) {
    return false;
  }
  return true;
}

export function EditorBubbleMenu({ editor }: EditorBubbleMenuProps) {
  const [openMenu, setOpenMenu] = useState<OpenSubmenu>(null);

  const currentBlockLabel = editor.isActive("heading", { level: 1 })
    ? "H1"
    : editor.isActive("heading", { level: 2 })
      ? "H2"
      : editor.isActive("heading", { level: 3 })
        ? "H3"
        : "Text";

  return (
    <BubbleMenu
      editor={editor}
      options={BUBBLE_MENU_OPTIONS}
      shouldShow={shouldShowBubbleMenu}
    >
      <div
        className="no-print relative flex items-center gap-0.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 p-1 text-xs text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
        onMouseDown={(e) => e.preventDefault()}
      >
        {/* Heading / Text Converter Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "heading" ? null : "heading"))
            }
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            title="Convert block type"
          >
            <span>{currentBlockLabel}</span>
            <CaretDown size={12} weight="duotone" className="text-[var(--text-muted)]" />
          </button>

          {openMenu === "heading" && (
            <div className="absolute top-full left-0 z-50 mt-1.5 w-32 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-1 shadow-xl backdrop-blur-md">
              {(
                [
                  {
                    label: "Text",
                    action: () => editor.chain().focus().setParagraph().run(),
                    active: !editor.isActive("heading"),
                  },
                  {
                    label: "Heading 1",
                    action: () =>
                      editor.chain().focus().toggleHeading({ level: 1 }).run(),
                    active: editor.isActive("heading", { level: 1 }),
                  },
                  {
                    label: "Heading 2",
                    action: () =>
                      editor.chain().focus().toggleHeading({ level: 2 }).run(),
                    active: editor.isActive("heading", { level: 2 }),
                  },
                  {
                    label: "Heading 3",
                    action: () =>
                      editor.chain().focus().toggleHeading({ level: 3 }).run(),
                    active: editor.isActive("heading", { level: 3 }),
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    opt.action();
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-[var(--bg-hover)]"
                  style={
                    opt.active
                      ? {
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent-primary)",
                        }
                      : undefined
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

        <MenuIconButton
          active={editor.isActive("bold")}
          label="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <TextB size={15} weight="duotone" />
        </MenuIconButton>

        <MenuIconButton
          active={editor.isActive("italic")}
          label="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <TextItalic size={15} weight="duotone" />
        </MenuIconButton>

        <MenuIconButton
          active={editor.isActive("underline")}
          label="Underline"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <TextUnderline size={15} weight="duotone" />
        </MenuIconButton>

        <MenuIconButton
          active={editor.isActive("strike")}
          label="Strikethrough"
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <TextStrikethrough size={15} weight="duotone" />
        </MenuIconButton>

        <MenuIconButton
          active={editor.isActive("code")}
          label="Inline Code"
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code size={15} weight="duotone" />
        </MenuIconButton>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

        {/* Text Color Picker */}
        <div className="relative">
          <MenuIconButton
            active={openMenu === "color"}
            label="Text Color"
            onClick={() =>
              setOpenMenu((prev) => (prev === "color" ? null : "color"))
            }
          >
            <Palette size={15} weight="duotone" />
          </MenuIconButton>

          {openMenu === "color" && (
            <div className="absolute top-full right-0 z-50 mt-1.5 flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-2 shadow-xl backdrop-blur-md">
              {TEXT_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch.label}
                  type="button"
                  title={`Text: ${swatch.label}`}
                  aria-label={`Text color ${swatch.label}`}
                  onClick={() => {
                    if (swatch.value) {
                      editor.chain().focus().setColor(swatch.value).run();
                    } else {
                      editor.chain().focus().unsetColor().run();
                    }
                    setOpenMenu(null);
                  }}
                  className="h-5 w-5 rounded-full border border-[var(--border-strong)] transition hover:scale-110"
                  style={{ backgroundColor: swatch.preview }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Multi-Color Highlight Picker */}
        <div className="relative">
          <MenuIconButton
            active={editor.isActive("highlight") || openMenu === "highlight"}
            label="Highlight Color"
            onClick={() =>
              setOpenMenu((prev) => (prev === "highlight" ? null : "highlight"))
            }
          >
            <Highlighter size={15} weight="duotone" />
          </MenuIconButton>

          {openMenu === "highlight" && (
            <div className="absolute top-full right-0 z-50 mt-1.5 flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-2 shadow-xl backdrop-blur-md">
              {HIGHLIGHT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.label}
                  type="button"
                  title={`Highlight: ${swatch.label}`}
                  aria-label={`Highlight ${swatch.label}`}
                  onClick={() => {
                    if (swatch.value) {
                      editor
                        .chain()
                        .focus()
                        .setHighlight({ color: swatch.value })
                        .run();
                    } else {
                      editor.chain().focus().unsetHighlight().run();
                    }
                    setOpenMenu(null);
                  }}
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-strong)] text-[10px] transition hover:scale-110"
                  style={{ backgroundColor: swatch.preview }}
                >
                  {swatch.value === null && "×"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </BubbleMenu>
  );
}

function MenuIconButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className="flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
      style={
        active
          ? {
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-primary)",
            }
          : { color: "var(--text-secondary)" }
      }
    >
      {children}
    </button>
  );
}
