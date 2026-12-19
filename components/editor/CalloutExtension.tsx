"use client";

import { Node, mergeAttributes } from "@tiptap/core";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import {
  BookOpenText,
  LightbulbFilament,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";

export type CalloutVariant = "definition" | "example" | "exam-tip" | "warning";

export interface CalloutPreset {
  id: CalloutVariant;
  label: string;
  accentHex: string;
  bgTint: string;
  borderTint: string;
  badgeBg: string;
}

export const CALLOUT_PRESETS: CalloutPreset[] = [
  {
    id: "definition",
    label: "Definition / និយមន័យ",
    accentHex: "#3b82f6",
    bgTint: "rgba(59, 130, 246, 0.08)",
    borderTint: "rgba(59, 130, 246, 0.3)",
    badgeBg: "rgba(59, 130, 246, 0.16)",
  },
  {
    id: "example",
    label: "Example / ឧទាហរណ៍",
    accentHex: "#10b981",
    bgTint: "rgba(16, 185, 129, 0.08)",
    borderTint: "rgba(16, 185, 129, 0.3)",
    badgeBg: "rgba(16, 185, 129, 0.16)",
  },
  {
    id: "exam-tip",
    label: "Exam Tip / ចំណាំប្រឡង",
    accentHex: "#f59e0b",
    bgTint: "rgba(245, 158, 11, 0.09)",
    borderTint: "rgba(245, 158, 11, 0.34)",
    badgeBg: "rgba(245, 158, 11, 0.17)",
  },
  {
    id: "warning",
    label: "Warning / ប្រយ័ត្ន",
    accentHex: "#f43f5e",
    bgTint: "rgba(244, 63, 94, 0.08)",
    borderTint: "rgba(244, 63, 94, 0.32)",
    badgeBg: "rgba(244, 63, 94, 0.16)",
  },
];

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    calloutBlock: {
      insertCallout: (variant?: CalloutVariant) => ReturnType;
    };
  }
}

function CalloutDuotoneIcon({ variant }: { variant: CalloutVariant }) {
  switch (variant) {
    case "example":
      return <LightbulbFilament size={17} weight="duotone" />;
    case "exam-tip":
      return <Sparkle size={17} weight="duotone" />;
    case "warning":
      return <WarningCircle size={17} weight="duotone" />;
    default:
      return <BookOpenText size={17} weight="duotone" />;
  }
}

function CalloutNodeView({ node, updateAttributes }: ReactNodeViewProps) {
  const variant = (node.attrs.variant as CalloutVariant) || "definition";
  const preset =
    CALLOUT_PRESETS.find((p) => p.id === variant) ?? CALLOUT_PRESETS[0];

  return (
    <NodeViewWrapper
      className="my-4 rounded-2xl border border-l-4 px-4 py-3.5 shadow-2xs transition-colors"
      style={{
        backgroundColor: preset.bgTint,
        borderColor: preset.borderTint,
        borderLeftColor: preset.accentHex,
      }}
      data-callout-variant={preset.id}
    >
      {/* Preset Header with Tinted 2D Duotone Icon Badge */}
      <div
        contentEditable={false}
        className="mb-2.5 flex items-center justify-between gap-2 select-none"
      >
        <div
          className="inline-flex items-center gap-2 text-xs font-semibold bilingual-ui-line"
          style={{ color: preset.accentHex }}
        >
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: preset.badgeBg,
              borderColor: preset.borderTint,
              color: preset.accentHex,
            }}
          >
            <CalloutDuotoneIcon variant={preset.id} />
          </span>
          <select
            aria-label="Callout preset type"
            value={preset.id}
            onChange={(e) =>
              updateAttributes({ variant: e.target.value as CalloutVariant })
            }
            className="cursor-pointer rounded-lg bg-transparent py-0.5 pr-1 text-xs font-semibold outline-none"
            style={{ color: preset.accentHex }}
          >
            {CALLOUT_PRESETS.map((item) => (
              <option
                key={item.id}
                value={item.id}
                className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Rich Nested Bilingual Content */}
      <div
        className="khmernote-nested-content pl-0.5 text-[var(--text-primary)]"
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

export const CalloutBlock = Node.create({
  name: "calloutBlock",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      variant: {
        default: "definition" as CalloutVariant,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "callout-block" }),
      0,
    ];
  },

  renderMarkdown(node, helpers) {
    const variant = (node.attrs?.variant as CalloutVariant) || "definition";
    const tagMap: Record<CalloutVariant, string> = {
      definition: "NOTE",
      example: "TIP",
      "exam-tip": "IMPORTANT",
      warning: "WARNING",
    };
    const preset =
      CALLOUT_PRESETS.find((p) => p.id === variant) ?? CALLOUT_PRESETS[0];
    const body = helpers.renderChildren(node.content ?? []).trim();
    const lines = body
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    return `> [!${tagMap[variant]}] ${preset.label}\n${lines}\n\n`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutNodeView);
  },

  addCommands() {
    return {
      insertCallout:
        (variant = "definition") =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { variant },
            content: [{ type: "paragraph" }],
          });
        },
    };
  },
});
