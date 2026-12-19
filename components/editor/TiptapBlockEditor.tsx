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
import { createSlashCommandExtension } from "@/components/editor/SlashCommandExtension";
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
      className={`khmernote-editor relative flex flex-1 flex-col ${
        isStudyMode ? "study-mode-active" : ""
      }`}
    >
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
