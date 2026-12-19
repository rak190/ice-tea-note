"use client";

import { Node, mergeAttributes } from "@tiptap/core";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { CaretCircleDown } from "@phosphor-icons/react";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    toggleBlock: {
      insertToggleBlock: (attrs?: {
        summary?: string;
        isOpen?: boolean;
      }) => ReturnType;
      collapseAllToggles: () => ReturnType;
    };
  }
}

function ToggleNodeView({ node, updateAttributes }: ReactNodeViewProps) {
  const summary =
    typeof node.attrs.summary === "string" ? node.attrs.summary : "";
  const isOpen = node.attrs.isOpen !== false;

  return (
    <NodeViewWrapper
      className="my-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 px-4 py-3 shadow-2xs transition-colors"
      data-toggle-open={String(isOpen)}
    >
      {/* Clickable 2D CaretCircleDown + Editable Bilingual Summary Title */}
      <div
        contentEditable={false}
        className="flex items-center gap-2.5 select-none"
      >
        <button
          type="button"
          onClick={() => updateAttributes({ isOpen: !isOpen })}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Collapse toggle block" : "Expand toggle block"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
          style={{ color: "var(--accent-primary)" }}
        >
          <CaretCircleDown
            size={20}
            weight="duotone"
            className={`transition-transform duration-150 ${
              isOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
        </button>

        <input
          type="text"
          value={summary}
          onChange={(e) => updateAttributes({ summary: e.target.value })}
          placeholder="Toggle question or heading — សំណួររំលឹកមេរៀន..."
          aria-label="Toggle summary title"
          className="w-full bg-transparent py-0.5 font-semibold text-[var(--text-primary)] placeholder:font-normal placeholder:text-[var(--text-muted)] outline-none"
          style={{
            fontFamily: "var(--font-note-heading)",
            fontSize: "var(--note-font-size)",
            lineHeight: 1.6,
          }}
        />
      </div>

      {/* Collapsible Nested Rich Content */}
      <div
        className={`khmernote-nested-content ml-3.5 border-l-2 border-[var(--border-strong)] pl-4 pt-2.5 ${
          isOpen ? "block" : "hidden"
        }`}
        style={{
          fontFamily: "var(--font-note-body)",
          fontSize: "var(--note-font-size)",
          lineHeight: "var(--note-line-height)",
        }}
      >
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
}

export const ToggleBlock = Node.create({
  name: "toggleBlock",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      summary: {
        default: "",
      },
      isOpen: {
        default: true,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "toggle-block" }),
      0,
    ];
  },

  renderMarkdown(node, helpers) {
    const summary =
      typeof node.attrs?.summary === "string" && node.attrs.summary.trim()
        ? node.attrs.summary.trim()
        : "Toggle";
    const body = helpers.renderChildren(node.content ?? []).trim();
    return `<details>\n<summary>${summary}</summary>\n\n${body}\n\n</details>\n\n`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(ToggleNodeView);
  },

  addCommands() {
    return {
      insertToggleBlock:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              summary: attrs?.summary ?? "",
              isOpen: attrs?.isOpen ?? true,
            },
            content: [{ type: "paragraph" }],
          });
        },
      collapseAllToggles:
        () =>
        ({ tr, state, dispatch }) => {
          let changed = false;
          state.doc.descendants((node, pos) => {
            if (node.type.name === this.name && node.attrs.isOpen !== false) {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                isOpen: false,
              });
              changed = true;
            }
          });
          if (changed && dispatch) {
            dispatch(tr);
          }
          return true;
        },
    };
  },
});
