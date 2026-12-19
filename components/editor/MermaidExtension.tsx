"use client";

import { useEffect, useId, useState } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import {
  Code,
  Columns,
  Eye,
  FlowArrow,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";

export type MermaidViewMode = "edit" | "split" | "preview";

export const MERMAID_TEMPLATES = {
  flowchart: `flowchart TD
  A["Start — ចាប់ផ្តើម"] --> B{"Is Valid? / ត្រឹមត្រូវ?"}
  B -- Yes --> C["Process Data — ដំណើរការទិន្នន័យ"]
  B -- No --> D["Handle Error — ដោះស្រាយកំហុស"]
  C --> E["End — បញ្ចប់"]`,
  sequence: `sequenceDiagram
  participant Client as Student App
  participant DB as IndexedDB (Dexie)
  Client->>DB: Save Note JSON
  DB-->>Client: Saved Offline`,
  erd: `erDiagram
  SEMESTER ||--o{ SUBJECT : contains
  SUBJECT ||--o{ NOTE : has
  NOTE {
    string id
    string title
    boolean isPinned
  }`,
} as const;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mermaidBlock: {
      insertMermaidBlock: (attrs?: {
        code?: string;
        viewMode?: MermaidViewMode;
      }) => ReturnType;
    };
  }
}

function isLightDocumentTheme(): boolean {
  if (typeof document === "undefined") return false;
  const theme = document.documentElement.getAttribute("data-theme");
  return theme === "paper-light" || theme === "warm-sepia";
}

function MermaidNodeView({
  node,
  updateAttributes,
  deleteNode,
}: ReactNodeViewProps) {
  const uniqueId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const code =
    typeof node.attrs.code === "string"
      ? node.attrs.code
      : MERMAID_TEMPLATES.flowchart;
  const viewMode: MermaidViewMode =
    node.attrs.viewMode === "edit" ||
    node.attrs.viewMode === "split" ||
    node.attrs.viewMode === "preview"
      ? node.attrs.viewMode
      : "split";

  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLightTheme, setIsLightTheme] = useState<boolean>(() =>
    isLightDocumentTheme()
  );

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => setIsLightTheme(isLightDocumentTheme());
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (viewMode === "edit") return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      const trimmed = code.trim();
      if (!trimmed) {
        if (!cancelled) {
          setSvgMarkup("");
          setErrorMessage("Enter Mermaid diagram syntax to render a preview.");
        }
        return;
      }

      try {
        const mermaidModule = await import("mermaid");
        const mermaid = mermaidModule.default;

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: isLightTheme ? "default" : "dark",
          fontFamily: "Inter, Kantumruy Pro, sans-serif",
        });

        const renderId = `kns-mermaid-${uniqueId}-${Date.now()}`;
        const { svg } = await mermaid.render(renderId, trimmed);
        if (!cancelled) {
          setSvgMarkup(svg);
          setErrorMessage(null);
        }
      } catch (err) {
        document
          .querySelectorAll(`[id^="d"][id*="kns-mermaid-${uniqueId}"]`)
          .forEach((el) => el.remove());

        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Invalid Mermaid diagram syntax.";
          setErrorMessage(message);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, viewMode, isLightTheme, uniqueId]);

  return (
    <NodeViewWrapper
      contentEditable={false}
      className="my-4 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xs"
    >
      {/* Header Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-2 text-xs select-none">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--accent-border)",
              color: "var(--accent-primary)",
            }}
          >
            <FlowArrow size={14} weight="duotone" />
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            Mermaid Diagram
          </span>
          <div className="hidden items-center gap-1 pl-1 sm:flex">
            {(["flowchart", "sequence", "erd"] as const).map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => updateAttributes({ code: MERMAID_TEMPLATES[tpl] })}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium capitalize text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {tpl === "erd" ? "ERD" : tpl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Mode Switcher */}
          <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5">
            {(
              [
                { id: "edit", label: "Edit Code", Icon: Code },
                { id: "split", label: "Split", Icon: Columns },
                { id: "preview", label: "Preview", Icon: Eye },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateAttributes({ viewMode: id })}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    active
                      ? "text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: "var(--accent-primary)" }
                      : undefined
                  }
                >
                  <Icon size={13} weight="duotone" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={deleteNode}
            title="Remove Mermaid diagram"
            aria-label="Remove Mermaid diagram"
            className="rounded-md p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-500"
          >
            <Trash size={14} weight="duotone" />
          </button>
        </div>
      </div>

      {/* Body Area */}
      <div
        className={`grid ${
          viewMode === "split" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {(viewMode === "edit" || viewMode === "split") && (
          <div
            className={`no-print flex flex-col ${
              viewMode === "split"
                ? "border-b border-[var(--border-subtle)] md:border-r md:border-b-0"
                : ""
            }`}
            style={{ backgroundColor: "var(--code-bg)" }}
          >
            <textarea
              value={code}
              onChange={(e) => updateAttributes({ code: e.target.value })}
              rows={7}
              spellCheck={false}
              aria-label="Mermaid diagram code"
              placeholder="flowchart TD&#10;  A[Start] --> B[End]"
              className="min-h-44 w-full flex-1 resize-y bg-transparent p-3.5 text-xs leading-relaxed text-[var(--code-text)] outline-none"
              style={{ fontFamily: "var(--font-code)" }}
            />
          </div>
        )}

        {(viewMode === "preview" || viewMode === "split") && (
          <div className="flex min-h-44 flex-col items-center justify-center overflow-x-auto bg-[var(--bg-canvas)] p-4">
            {errorMessage ? (
              <div className="flex w-full items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-500">
                <WarningCircle size={17} weight="duotone" className="mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold">Mermaid Syntax Error</div>
                  <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[11px] opacity-90">
                    {errorMessage}
                  </pre>
                </div>
              </div>
            ) : svgMarkup ? (
              <div
                className="flex max-w-full justify-center [&_svg]:h-auto [&_svg]:max-w-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                Rendering diagram...
              </span>
            )}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const MermaidBlock = Node.create({
  name: "mermaidBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      code: {
        default: MERMAID_TEMPLATES.flowchart,
      },
      viewMode: {
        default: "split" as MermaidViewMode,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="mermaid-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "mermaid-block" }),
    ];
  },

  renderMarkdown(node) {
    const code =
      typeof node.attrs?.code === "string" ? node.attrs.code.trim() : "";
    return `\`\`\`mermaid\n${code}\n\`\`\`\n\n`;
  },

  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeView);
  },

  addCommands() {
    return {
      insertMermaidBlock:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent([
            {
              type: this.name,
              attrs: {
                code: attrs?.code ?? MERMAID_TEMPLATES.flowchart,
                viewMode: attrs?.viewMode ?? "split",
              },
            },
            { type: "paragraph" },
          ]);
        },
    };
  },
});
