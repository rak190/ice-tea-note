"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Editor, JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import { Mathematics, migrateMathStrings } from "@tiptap/extension-mathematics";
import { Markdown } from "@tiptap/markdown";
import { StudioCodeBlock } from "@/components/editor/CodeBlockExtension";
import { MermaidBlock } from "@/components/editor/MermaidExtension";
import { CalloutBlock } from "@/components/editor/CalloutExtension";
import { ToggleBlock } from "@/components/editor/ToggleExtension";
import { ImageBlock } from "@/components/editor/ImageBlockExtension";
import { createSlashCommandExtension } from "@/components/editor/SlashCommandExtension";
import { compressAndStoreImage } from "@/lib/images";
import { EditorBubbleMenu } from "@/components/editor/EditorBubbleMenu";
import { TableFloatingToolbar } from "@/components/editor/TableFloatingToolbar";
import {
  MathInputModal,
  type MathModalState,
} from "@/components/editor/MathInputModal";

interface TiptapBlockEditorProps {
  initialContent: JSONContent | string;
  initialContentType?: "json" | "markdown";
  isStudyMode?: boolean;
  onEditorReady?: (editor: Editor | null) => void;
  onChange: (json: JSONContent, plainText: string) => void;
}

export function TiptapBlockEditor({
  initialContent,
  initialContentType = "json",
  isStudyMode = false,
  onEditorReady,
  onChange,
}: TiptapBlockEditorProps) {
  const [mathModal, setMathModal] = useState<MathModalState | null>(null);
  const [imageStatus, setImageStatus] = useState<{
    type: "loading" | "error";
    message: string;
  } | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const onChangeRef = useRef(onChange);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        codeBlock: false,
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === "heading") {
            return "Heading — ចំណងជើង...";
          }
          return "Type '/' for commands — វាយ '/' ដើម្បីជ្រើសរើសប្លុក...";
        },
        includeChildren: true,
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown,
      StudioCodeBlock,
      MermaidBlock,
      CalloutBlock,
      ToggleBlock,
      ImageBlock,
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
        },
        inlineOptions: {
          onClick: (node, pos) => {
            setMathModal({
              mode: "inline",
              initialLatex: String(node.attrs.latex ?? ""),
              pos,
            });
          },
        },
        blockOptions: {
          onClick: (node, pos) => {
            setMathModal({
              mode: "block",
              initialLatex: String(node.attrs.latex ?? ""),
              pos,
            });
          },
        },
      }),
      createSlashCommandExtension((mode) => {
        setMathModal({
          mode,
          initialLatex:
            mode === "block"
              ? "T(n) = aT\\left(\\frac{n}{b}\\right) + f(n)"
              : "O(n \\log n)",
          pos: null,
        });
      }),
    ],
    []
  );

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions,
    content: initialContent,
    ...(initialContentType === "markdown"
      ? { contentType: "markdown" as const }
      : {}),
    editorProps: {
      handlePaste(view, event) {
        const clipboard = event.clipboardData;
        if (!clipboard) return false;

        const imageFiles: File[] = [];
        for (const item of Array.from(clipboard.items)) {
          if (item.kind === "file" && item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }
        if (imageFiles.length === 0 && clipboard.files.length > 0) {
          for (const file of Array.from(clipboard.files)) {
            if (file.type.startsWith("image/")) {
              imageFiles.push(file);
            }
          }
        }
        if (imageFiles.length === 0) return false;

        event.preventDefault();
        setImageStatus({
          type: "loading",
          message:
            imageFiles.length > 1
              ? `Optimizing ${imageFiles.length} pasted images...`
              : "Optimizing pasted image...",
        });

        void (async () => {
          try {
            const nodeType = view.state.schema.nodes.imageBlock;
            if (!nodeType) return;
            for (const file of imageFiles) {
              const saved = await compressAndStoreImage(file);
              const node = nodeType.create({
                imageId: saved.id,
                src: null,
                alt: saved.name,
                caption: "",
                widthPercent: 100,
                align: "center",
              });
              const tr = view.state.tr.replaceSelectionWith(node);
              view.dispatch(tr);
            }
            setImageStatus(null);
          } catch (err) {
            setImageStatus({
              type: "error",
              message:
                err instanceof Error ? err.message : "Failed to paste image.",
            });
            setTimeout(() => setImageStatus(null), 4000);
          }
        })();

        return true;
      },
      handleDrop(view, event, _slice, moved) {
        if (moved) return false;
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;

        const imageFiles = Array.from(files).filter((file) =>
          file.type.startsWith("image/")
        );
        if (imageFiles.length === 0) return false;

        event.preventDefault();
        setIsDraggingImage(false);

        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        let insertPos = coords?.pos ?? view.state.selection.to;

        setImageStatus({
          type: "loading",
          message:
            imageFiles.length > 1
              ? `Optimizing ${imageFiles.length} dropped images...`
              : "Optimizing dropped image...",
        });

        void (async () => {
          try {
            const nodeType = view.state.schema.nodes.imageBlock;
            if (!nodeType) return;
            for (const file of imageFiles) {
              const saved = await compressAndStoreImage(file);
              const node = nodeType.create({
                imageId: saved.id,
                src: null,
                alt: saved.name,
                caption: "",
                widthPercent: 100,
                align: "center",
              });
              const clampedPos = Math.min(insertPos, view.state.doc.content.size);
              const tr = view.state.tr.insert(clampedPos, node);
              view.dispatch(tr);
              insertPos = clampedPos + node.nodeSize;
            }
            setImageStatus(null);
          } catch (err) {
            setImageStatus({
              type: "error",
              message:
                err instanceof Error ? err.message : "Failed to drop image.",
            });
            setTimeout(() => setImageStatus(null), 4000);
          }
        })();

        return true;
      },
    },
    onCreate({ editor: ed }) {
      migrateMathStrings(ed);
      if (initialContentType === "markdown") {
        onChangeRef.current(
          ed.getJSON(),
          ed.getText({ blockSeparator: "\n" })
        );
      }
    },
    onUpdate({ editor: ed }) {
      onChangeRef.current(
        ed.getJSON(),
        ed.getText({ blockSeparator: "\n" })
      );
    },
  });

  useEffect(() => {
    onEditorReady?.(editor);
    return () => {
      onEditorReady?.(null);
    };
  }, [editor, onEditorReady]);

  // Collapse all toggles when Study Mode turns on; clear reveal marks when turning off
  useEffect(() => {
    if (!editor) return;
    if (isStudyMode) {
      editor.commands.collapseAllToggles();
    } else if (containerRef.current) {
      containerRef.current
        .querySelectorAll("mark[data-revealed]")
        .forEach((el) => el.removeAttribute("data-revealed"));
    }
  }, [isStudyMode, editor]);

  // Click-to-reveal blurred <mark> highlights during Study Mode
  function handleContainerClick(event: React.MouseEvent<HTMLDivElement>) {
    if (!isStudyMode) return;
    const target = event.target as HTMLElement | null;
    const markEl = target?.closest("mark");
    if (markEl) {
      const current = markEl.getAttribute("data-revealed") === "true";
      if (current) {
        markEl.removeAttribute("data-revealed");
      } else {
        markEl.setAttribute("data-revealed", "true");
      }
    }
  }

  function handleMathSubmit(
    latex: string,
    mode: "inline" | "block",
    pos: number | null
  ) {
    if (!editor) return;
    if (pos !== null) {
      if (mode === "inline") {
        editor.chain().setNodeSelection(pos).updateInlineMath({ latex }).focus().run();
      } else {
        editor.chain().setNodeSelection(pos).updateBlockMath({ latex }).focus().run();
      }
    } else if (mode === "inline") {
      editor.chain().focus().insertInlineMath({ latex }).run();
    } else {
      editor.chain().focus().insertBlockMath({ latex }).run();
    }
  }

  function handleMathDelete(mode: "inline" | "block", pos: number) {
    if (!editor) return;
    if (mode === "inline") {
      editor.chain().setNodeSelection(pos).deleteInlineMath({ pos }).focus().run();
    } else {
      editor.chain().setNodeSelection(pos).deleteBlockMath({ pos }).focus().run();
    }
  }

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          setIsDraggingImage(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDraggingImage(false);
        }
      }}
      onDrop={() => setIsDraggingImage(false)}
      className={`khmernote-editor relative flex flex-1 flex-col rounded-2xl transition ${
        isStudyMode ? "study-mode-active" : ""
      } ${
        isDraggingImage
          ? "ring-2 ring-[var(--accent-primary)] ring-offset-4 ring-offset-[var(--bg-canvas)]"
          : ""
      }`}
    >
      {imageStatus && (
        <div
          className={`no-print mb-3 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
            imageStatus.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
              : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          <span>{imageStatus.message}</span>
        </div>
      )}

      {editor && <TableFloatingToolbar editor={editor} />}
      {editor && <EditorBubbleMenu editor={editor} />}

      <EditorContent editor={editor} className="flex-1" />

      <MathInputModal
        modal={mathModal}
        onClose={() => setMathModal(null)}
        onSubmit={handleMathSubmit}
        onDelete={handleMathDelete}
      />
    </div>
  );
}
