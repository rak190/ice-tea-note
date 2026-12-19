"use client";

import { useState } from "react";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { common, createLowlight } from "lowlight";
import { Check, CodeBlock as CodeBlockIcon, Copy } from "@phosphor-icons/react";

const lowlight = createLowlight(common);
lowlight.registerAlias("xml", "html");

export const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "sql", label: "SQL" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "bash", label: "Bash / Shell" },
  { value: "json", label: "JSON" },
  { value: "plaintext", label: "Plain Text" },
] as const;

function CodeBlockNodeView({ node, updateAttributes }: ReactNodeViewProps) {
  const [copied, setCopied] = useState(false);
  const currentLanguage =
    typeof node.attrs.language === "string" && node.attrs.language.length > 0
      ? node.attrs.language
      : "plaintext";

  async function handleCopy() {
    const codeText = node.textContent;
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = codeText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <NodeViewWrapper className="my-4 overflow-hidden rounded-2xl border border-[var(--border-strong)] shadow-xs">
      {/* Code Block Header Bar */}
      <div
        contentEditable={false}
        className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2 text-xs select-none"
        style={{ backgroundColor: "var(--code-header)" }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--accent-border)",
              color: "var(--accent-primary)",
            }}
          >
            <CodeBlockIcon size={14} weight="duotone" />
          </span>
          <select
            aria-label="Code block language"
            value={currentLanguage}
            onChange={(e) => updateAttributes({ language: e.target.value })}
            className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] outline-none transition hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)]"
          >
            {CODE_LANGUAGES.map((lang) => (
              <option
                key={lang.value}
                value={lang.value}
                className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="no-print inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check size={13} weight="duotone" className="text-emerald-500" />
              <span className="text-emerald-500">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={13} weight="duotone" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>

      {/* Highlighted Code Surface */}
      <pre
        className="khmernote-code-pre m-0 overflow-x-auto p-4"
        style={{ fontFamily: "var(--font-code)" }}
      >
        <NodeViewContent as="div" className="font-inherit whitespace-pre" />
      </pre>
    </NodeViewWrapper>
  );
}

export const StudioCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockNodeView);
  },
}).configure({
  lowlight,
  defaultLanguage: "javascript",
});
