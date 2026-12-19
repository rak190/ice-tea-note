"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { Extension, type Editor, type Range } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, {
  type SuggestionKeyDownProps,
  type SuggestionProps,
} from "@tiptap/suggestion";
import { computePosition, flip, offset, shift } from "@floating-ui/dom";
import {
  BookOpenText,
  CaretCircleDown,
  CheckSquare,
  CodeBlock,
  FlowArrow,
  Image as ImageIcon,
  LightbulbFilament,
  ListBullets,
  ListNumbers,
  MathOperations,
  Minus,
  Quotes,
  Sparkle,
  Table,
  TextHOne,
  TextHThree,
  TextHTwo,
  WarningCircle,
  type IconProps,
} from "@phosphor-icons/react";

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  category: "Basic" | "IT & Math" | "Bilingual Callouts";
  keywords: string[];
  icon: ComponentType<IconProps>;
  accentColor?: string;
  command: (ctx: { editor: Editor; range: Range }) => void;
}

interface SlashMenuListRef {
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
}

interface SlashMenuListProps {
  items: SlashCommandItem[];
  command: (item: SlashCommandItem) => void;
}

const SlashMenuList = forwardRef<SlashMenuListRef, SlashMenuListProps>(
  function SlashMenuList({ items, command }, ref) {
    const [rawSelectedIndex, setRawSelectedIndex] = useState(0);
    const listRef = useRef<HTMLDivElement | null>(null);

    const selectedIndex =
      items.length === 0 ? 0 : Math.min(rawSelectedIndex, items.length - 1);

    useEffect(() => {
      const container = listRef.current;
      if (!container) return;
      const activeEl = container.querySelector<HTMLElement>(
        `[data-slash-index="${selectedIndex}"]`
      );
      activeEl?.scrollIntoView({ block: "nearest" });
    }, [selectedIndex]);

    useImperativeHandle(ref, () => ({
      onKeyDown({ event }: SuggestionKeyDownProps) {
        if (items.length === 0) return false;
        if (event.key === "ArrowUp") {
          setRawSelectedIndex(
            (prev) => (prev - 1 + items.length) % items.length
          );
          return true;
        }
        if (event.key === "ArrowDown") {
          setRawSelectedIndex((prev) => (prev + 1) % items.length);
          return true;
        }
        if (event.key === "Enter") {
          const item = items[selectedIndex];
          if (item) command(item);
          return true;
        }
        return false;
      },
    }));

    const grouped = useMemo(() => {
      const order: Array<SlashCommandItem["category"]> = [
        "Basic",
        "IT & Math",
        "Bilingual Callouts",
      ];
      return order
        .map((cat) => ({
          category: cat,
          entries: items
            .map((item, idx) => ({ item, idx }))
            .filter((entry) => entry.item.category === cat),
        }))
        .filter((group) => group.entries.length > 0);
    }, [items]);

    return (
      <div
        ref={listRef}
        role="listbox"
        aria-label="Insert block slash commands"
        className="no-print z-50 max-h-84 w-84 overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 p-2 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
      >
        {items.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-[var(--text-muted)]">
            No matching blocks found
          </div>
        ) : (
          <div className="space-y-2">
            {grouped.map((group) => (
              <div key={group.category}>
                <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  {group.category}
                </div>
                <div className="space-y-0.5">
                  {group.entries.map(({ item, idx }) => {
                    const Icon = item.icon;
                    const active = idx === selectedIndex;
                    const tint = item.accentColor ?? "var(--accent-primary)";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        data-slash-index={idx}
                        onMouseEnter={() => setRawSelectedIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          command(item);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition"
                        style={
                          active
                            ? { backgroundColor: "var(--accent-soft)" }
                            : undefined
                        }
                      >
                        <span
                          className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg border"
                          style={
                            item.accentColor
                              ? {
                                  backgroundColor: `${item.accentColor}1c`,
                                  borderColor: `${item.accentColor}3d`,
                                  color: item.accentColor,
                                }
                              : {
                                  backgroundColor: "var(--bg-surface)",
                                  borderColor: "var(--border-subtle)",
                                  color: tint,
                                }
                          }
                        >
                          <Icon size={16} weight="duotone" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-[var(--text-primary)] bilingual-ui-line">
                            {item.title}
                          </div>
                          <div className="truncate text-[10.5px] text-[var(--text-muted)]">
                            {item.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);

function buildSlashItems(
  onRequestMathModal: (mode: "inline" | "block") => void
): SlashCommandItem[] {
  return [
    {
      id: "h1",
      title: "Heading 1",
      description: "Large section title (ចំណងជើងធំ)",
      category: "Basic",
      keywords: ["h1", "heading", "title", "ចំណងជើង"],
      icon: TextHOne,
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setNode("heading", { level: 1 })
          .run(),
    },
    {
      id: "h2",
      title: "Heading 2",
      description: "Medium topic heading",
      category: "Basic",
      keywords: ["h2", "heading", "subtitle"],
      icon: TextHTwo,
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setNode("heading", { level: 2 })
          .run(),
    },
    {
      id: "h3",
      title: "Heading 3",
      description: "Small subsection heading",
      category: "Basic",
      keywords: ["h3", "heading", "small"],
      icon: TextHThree,
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setNode("heading", { level: 3 })
          .run(),
    },
    {
      id: "bullet-list",
      title: "Bullet List",
      description: "Simple unordered list",
      category: "Basic",
      keywords: ["bullet", "list", "ul", "points"],
      icon: ListBullets,
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).toggleBulletList().run(),
    },
    {
      id: "ordered-list",
      title: "Numbered List",
      description: "Step-by-step ordered list",
      category: "Basic",
      keywords: ["number", "ordered", "ol", "steps"],
      icon: ListNumbers,
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
    },
    {
      id: "task-list",
      title: "Task Checklist",
      description: "Interactive to-do checklist",
      category: "Basic",
      keywords: ["todo", "task", "checklist", "checkbox"],
      icon: CheckSquare,
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).toggleTaskList().run(),
    },
    {
      id: "blockquote",
      title: "Blockquote",
      description: "Highlight a lecture quote",
      category: "Basic",
      keywords: ["quote", "blockquote", "citation"],
      icon: Quotes,
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
    },
    {
      id: "image",
      title: "Image",
      description: "Upload, paste, or embed an image (រូបភាព)",
      category: "Basic",
      keywords: [
        "image",
        "img",
        "photo",
        "picture",
        "upload",
        "screenshot",
        "រូបភាព",
      ],
      icon: ImageIcon,
      accentColor: "#f59e0b",
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).insertImageBlock().run(),
    },
    {
      id: "divider",
      title: "Divider",
      description: "Horizontal section rule",
      category: "Basic",
      keywords: ["hr", "divider", "line", "separator"],
      icon: Minus,
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
    },
    {
      id: "code-block",
      title: "Code Block",
      description: "Syntax-highlighted code with Copy button",
      category: "IT & Math",
      keywords: ["code", "snippet", "python", "js", "cpp", "sql", "java"],
      icon: CodeBlock,
      accentColor: "#3b82f6",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setCodeBlock({ language: "python" })
          .run(),
    },
    {
      id: "mermaid",
      title: "Mermaid Diagram",
      description: "Flowchart, Sequence diagram, or ERD",
      category: "IT & Math",
      keywords: ["mermaid", "diagram", "flowchart", "erd", "sequence", "graph"],
      icon: FlowArrow,
      accentColor: "#06b6d4",
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).insertMermaidBlock().run(),
    },
    {
      id: "block-math",
      title: "Math Formula (Block)",
      description: "Display LaTeX equation rendered via KaTeX",
      category: "IT & Math",
      keywords: ["math", "latex", "katex", "equation", "formula", "sigma"],
      icon: MathOperations,
      accentColor: "#8b5cf6",
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).run();
        onRequestMathModal("block");
      },
    },
    {
      id: "inline-math",
      title: "Inline Math Formula",
      description: "Inline LaTeX e.g. O(n log n)",
      category: "IT & Math",
      keywords: ["inline", "math", "latex", "bigo", "complexity"],
      icon: MathOperations,
      accentColor: "#8b5cf6",
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).run();
        onRequestMathModal("inline");
      },
    },
    {
      id: "toggle-block",
      title: "Toggle Block",
      description: "Collapsible active-recall Q&A section",
      category: "IT & Math",
      keywords: ["toggle", "collapse", "accordion", "qa", "flashcard", "សំណួរ"],
      icon: CaretCircleDown,
      accentColor: "#10b981",
      command: ({ editor, range }) =>
        editor.chain().focus().deleteRange(range).insertToggleBlock().run(),
    },
    {
      id: "table",
      title: "Table (3×3)",
      description: "Resizable comparison table",
      category: "IT & Math",
      keywords: ["table", "grid", "matrix", "តារាង"],
      icon: Table,
      accentColor: "#f59e0b",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
    {
      id: "callout-definition",
      title: "Callout: Definition / និយមន័យ",
      description: "Blue definition study box",
      category: "Bilingual Callouts",
      keywords: ["callout", "definition", "និយមន័យ", "blue", "info"],
      icon: BookOpenText,
      accentColor: "#3b82f6",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertCallout("definition")
          .run(),
    },
    {
      id: "callout-example",
      title: "Callout: Example / ឧទាហរណ៍",
      description: "Emerald worked example box",
      category: "Bilingual Callouts",
      keywords: ["callout", "example", "ឧទាហរណ៍", "green", "emerald"],
      icon: LightbulbFilament,
      accentColor: "#10b981",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertCallout("example")
          .run(),
    },
    {
      id: "callout-exam-tip",
      title: "Callout: Exam Tip / ចំណាំប្រឡង",
      description: "Amber exam & quiz reminder",
      category: "Bilingual Callouts",
      keywords: ["callout", "exam", "tip", "ចំណាំប្រឡង", "amber", "note"],
      icon: Sparkle,
      accentColor: "#f59e0b",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertCallout("exam-tip")
          .run(),
    },
    {
      id: "callout-warning",
      title: "Callout: Warning / ប្រយ័ត្ន",
      description: "Rose caution & common pitfall box",
      category: "Bilingual Callouts",
      keywords: ["callout", "warning", "ប្រយ័ត្ន", "rose", "alert", "pitfall"],
      icon: WarningCircle,
      accentColor: "#f43f5e",
      command: ({ editor, range }) =>
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertCallout("warning")
          .run(),
    },
  ];
}

export function createSlashCommandExtension(
  onRequestMathModal: (mode: "inline" | "block") => void
) {
  const allItems = buildSlashItems(onRequestMathModal);

  return Extension.create({
    name: "slashCommand",

    addProseMirrorPlugins() {
      return [
        Suggestion<SlashCommandItem>({
          editor: this.editor,
          char: "/",
          startOfLine: false,
          items: ({ query }) => {
            const q = query.trim().toLowerCase();
            if (!q) return allItems;
            return allItems.filter(
              (item) =>
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.keywords.some((kw) => kw.toLowerCase().includes(q))
            );
          },
          command: ({ editor, range, props }) => {
            props.command({ editor, range });
          },
          render: () => {
            let component: ReactRenderer<SlashMenuListRef> | null = null;
            let popupEl: HTMLDivElement | null = null;

            const updatePosition = (props: SuggestionProps<SlashCommandItem>) => {
              if (!popupEl || !props.clientRect) return;
              const rect = props.clientRect();
              if (!rect) return;

              const virtualReference = {
                getBoundingClientRect: () => rect,
              };

              void computePosition(virtualReference, popupEl, {
                placement: "bottom-start",
                strategy: "fixed",
                middleware: [
                  offset(8),
                  flip({ padding: 12 }),
                  shift({ padding: 12 }),
                ],
              }).then(({ x, y }) => {
                if (!popupEl) return;
                popupEl.style.left = `${x}px`;
                popupEl.style.top = `${y}px`;
              });
            };

            const destroy = () => {
              if (popupEl && popupEl.parentNode) {
                popupEl.parentNode.removeChild(popupEl);
              }
              popupEl = null;
              component?.destroy();
              component = null;
            };

            return {
              onStart: (props) => {
                component = new ReactRenderer(SlashMenuList, {
                  props: {
                    items: props.items,
                    command: props.command,
                  },
                  editor: props.editor,
                });

                popupEl = document.createElement("div");
                popupEl.style.position = "fixed";
                popupEl.style.zIndex = "60";
                popupEl.style.top = "0px";
                popupEl.style.left = "0px";
                popupEl.appendChild(component.element);
                document.body.appendChild(popupEl);

                updatePosition(props);
              },

              onUpdate: (props) => {
                component?.updateProps({
                  items: props.items,
                  command: props.command,
                });
                updatePosition(props);
              },

              onKeyDown: (props) => {
                if (props.event.key === "Escape") {
                  destroy();
                  return true;
                }
                return component?.ref?.onKeyDown(props) ?? false;
              },

              onExit: () => {
                destroy();
              },
            };
          },
        }),
      ];
    },
  });
}
