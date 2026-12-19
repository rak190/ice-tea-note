"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { Node, mergeAttributes } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import {
  ArrowsOutSimple,
  Image as ImageIcon,
  LinkSimple,
  SpinnerGap,
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  compressAndStoreImage,
  formatImageBytes,
  getCachedImageSync,
  resolveImageRecord,
} from "@/lib/images";
import type { ImageAlign, StoredImage } from "@/types";

export interface ImageBlockAttrs {
  imageId?: string | null;
  src?: string | null;
  alt?: string;
  caption?: string;
  widthPercent?: number;
  align?: ImageAlign;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageBlock: {
      insertImageBlock: (attrs?: ImageBlockAttrs) => ReturnType;
    };
  }
}

const WIDTH_PRESETS = [50, 75, 100] as const;

function clampWidth(val: unknown): number {
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return 100;
  return Math.max(20, Math.min(100, Math.round(num)));
}

function normalizeAlign(val: unknown): ImageAlign {
  if (val === "left" || val === "center" || val === "right") return val;
  return "center";
}

function ImageBlockView({
  node,
  selected,
  updateAttributes,
  deleteNode,
}: ReactNodeViewProps) {
  const imageId =
    typeof node.attrs.imageId === "string" && node.attrs.imageId.trim()
      ? node.attrs.imageId
      : null;
  const externalSrc =
    typeof node.attrs.src === "string" && node.attrs.src.trim()
      ? node.attrs.src
      : null;
  const alt = typeof node.attrs.alt === "string" ? node.attrs.alt : "";
  const caption =
    typeof node.attrs.caption === "string" ? node.attrs.caption : "";
  const widthPercent = clampWidth(node.attrs.widthPercent);
  const align = normalizeAlign(node.attrs.align);

  const [storedRecord, setStoredRecord] = useState<StoredImage | null>(() =>
    imageId ? getCachedImageSync(imageId) ?? null : null
  );
  const [loadMissing, setLoadMissing] = useState(false);

  // Picker state (when empty)
  const [pickerTab, setPickerTab] = useState<"upload" | "link">("upload");
  const [urlInput, setUrlInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Resize & Lightbox state
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Resolve local image from Dexie when imageId is present
  useEffect(() => {
    if (!imageId) return;
    let cancelled = false;
    resolveImageRecord(imageId)
      .then((rec) => {
        if (cancelled) return;
        if (rec) {
          setStoredRecord(rec);
          setLoadMissing(false);
        } else {
          setStoredRecord(null);
          setLoadMissing(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  // Close lightbox on Escape
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen]);

  const resolvedSrc = imageId ? storedRecord?.dataUrl ?? null : externalSrc;
  const effectiveWidth = liveWidth ?? widthPercent;

  async function handleFileSelection(file: File) {
    setUploadError(null);
    setIsUploading(true);
    try {
      const saved = await compressAndStoreImage(file);
      setStoredRecord(saved);
      setLoadMissing(false);
      updateAttributes({
        imageId: saved.id,
        src: null,
        alt: saved.name,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to process image."
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileSelection(file);
    }
    e.target.value = "";
  }

  function handlePickerDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/")
    );
    if (file) {
      void handleFileSelection(file);
    } else {
      setUploadError("Please drop a valid image file (PNG, JPG, WebP, GIF, SVG).");
    }
  }

  function handleLinkSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (
      !/^https?:\/\//i.test(trimmed) &&
      !trimmed.startsWith("data:image/")
    ) {
      setUploadError("Please enter a valid http:// or https:// image URL.");
      return;
    }
    setUploadError(null);
    updateAttributes({
      imageId: null,
      src: trimmed,
      alt: alt || "Embedded image",
    });
  }

  function startResize(
    side: "left" | "right",
    e: ReactPointerEvent<HTMLButtonElement>
  ) {
    e.preventDefault();
    e.stopPropagation();

    const containerWidth = wrapperRef.current?.clientWidth || 720;
    const startX = e.clientX;
    const startPercent = widthPercent;
    const direction = side === "right" ? 1 : -1;
    // When centered, dragging one side expands symmetrically (2x visual feel)
    const multiplier = align === "center" ? 2 : 1;

    let latest = startPercent;
    setLiveWidth(startPercent);

    const onMove = (moveEvent: PointerEvent) => {
      const deltaPx = (moveEvent.clientX - startX) * direction * multiplier;
      const deltaPct = (deltaPx / containerWidth) * 100;
      latest = clampWidth(startPercent + deltaPct);
      setLiveWidth(latest);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setLiveWidth(null);
      updateAttributes({ widthPercent: latest });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const justifyClass =
    align === "left"
      ? "justify-start"
      : align === "right"
        ? "justify-end"
        : "justify-center";

  // 1. Empty / Picker state (triggered by /image slash command)
  if (!imageId && !externalSrc) {
    return (
      <NodeViewWrapper
        data-type="image-block"
        className="no-print my-4"
        contentEditable={false}
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handlePickerDrop}
          className="rounded-2xl border bg-[var(--bg-surface)] p-4 transition"
          style={{
            borderColor: isDragOver
              ? "var(--accent-primary)"
              : "var(--border-strong)",
            backgroundColor: isDragOver
              ? "var(--accent-soft)"
              : "var(--bg-surface)",
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setPickerTab("upload");
                  setUploadError(null);
                }}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition"
                style={
                  pickerTab === "upload"
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-primary)",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                <UploadSimple size={14} weight="duotone" />
                Upload
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickerTab("link");
                  setUploadError(null);
                }}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition"
                style={
                  pickerTab === "link"
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-primary)",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                <LinkSimple size={14} weight="duotone" />
                Embed Link
              </button>
            </div>

            <button
              type="button"
              onClick={deleteNode}
              title="Remove image block"
              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-rose-400"
            >
              <X size={15} weight="bold" />
            </button>
          </div>

          {pickerTab === "upload" ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 px-4 py-6 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                className="hidden"
              />
              {isUploading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <SpinnerGap
                    size={24}
                    weight="duotone"
                    className="animate-spin text-[var(--accent-primary)]"
                  />
                  <span>Compressing &amp; saving locally...</span>
                </div>
              ) : (
                <>
                  <span
                    className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    <ImageIcon size={22} weight="duotone" />
                  </span>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Drop an image here, paste with Ctrl+V, or browse
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Auto-optimized (max 1600px WebP) and saved offline in IndexedDB
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
                    style={{ backgroundColor: "var(--accent-primary)" }}
                  >
                    <UploadSimple size={14} weight="bold" />
                    Choose Image
                  </button>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleLinkSubmit} className="flex items-center gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/diagram.png"
                autoFocus
                className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: "var(--accent-primary)" }}
              >
                Embed
              </button>
            </form>
          )}

          {uploadError && (
            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-400">
              <WarningCircle size={14} weight="duotone" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      </NodeViewWrapper>
    );
  }

  // 2. Rendered Image Block
  return (
    <NodeViewWrapper
      data-type="image-block"
      className="my-4 select-none"
      contentEditable={false}
    >
      <div ref={wrapperRef} className={`flex w-full ${justifyClass}`}>
        <figure
          className="group relative flex flex-col items-center transition-[width] duration-75"
          style={{ width: `${effectiveWidth}%`, maxWidth: "100%" }}
        >
          {/* Floating Controls Toolbar (hover or selected) */}
          <div
            className={`no-print absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/92 p-1 shadow-lg backdrop-blur-md transition-opacity ${
              selected || liveWidth !== null
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {/* Width Presets */}
            <div className="flex items-center gap-0.5 pr-1 border-r border-[var(--border-subtle)]">
              {WIDTH_PRESETS.map((preset) => {
                const isActive = effectiveWidth === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateAttributes({ widthPercent: preset })}
                    title={`Set width to ${preset}%`}
                    className="rounded-lg px-1.5 py-0.5 text-[11px] font-medium transition"
                    style={
                      isActive
                        ? {
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-primary)",
                          }
                        : { color: "var(--text-secondary)" }
                    }
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>

            {/* Alignment */}
            <div className="flex items-center gap-0.5 pr-1 border-r border-[var(--border-subtle)]">
              {(
                [
                  { id: "left", icon: TextAlignLeft, label: "Align left" },
                  { id: "center", icon: TextAlignCenter, label: "Align center" },
                  { id: "right", icon: TextAlignRight, label: "Align right" },
                ] as const
              ).map(({ id, icon: AlignIcon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateAttributes({ align: id })}
                  title={label}
                  className="rounded-lg p-1 transition"
                  style={
                    align === id
                      ? {
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent-primary)",
                        }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  <AlignIcon size={14} weight="duotone" />
                </button>
              ))}
            </div>

            {/* Lightbox Zoom */}
            {resolvedSrc && (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                title="View full size"
                className="rounded-lg p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <ArrowsOutSimple size={14} weight="duotone" />
              </button>
            )}

            {/* Delete */}
            <button
              type="button"
              onClick={deleteNode}
              title="Delete image"
              className="rounded-lg p-1 text-[var(--text-secondary)] transition hover:bg-rose-500/15 hover:text-rose-400"
            >
              <Trash size={14} weight="duotone" />
            </button>
          </div>

          {/* Image Frame + Left/Right Drag-to-Resize Handles */}
          <div
            className="relative w-full overflow-hidden rounded-xl border bg-[var(--bg-surface)]/50 transition"
            style={{
              borderColor: selected
                ? "var(--accent-primary)"
                : "var(--border-subtle)",
              boxShadow: selected
                ? "0 0 0 2px var(--accent-soft)"
                : undefined,
            }}
          >
            {loadMissing ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-xs text-[var(--text-muted)]">
                <WarningCircle size={22} weight="duotone" className="text-amber-400" />
                <span>Image not found in local storage ({imageId})</span>
              </div>
            ) : !resolvedSrc ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--text-muted)]">
                <SpinnerGap size={18} weight="duotone" className="animate-spin" />
                <span>Loading image...</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedSrc}
                alt={caption || alt || "Note image"}
                onClick={() => setIsLightboxOpen(true)}
                draggable={false}
                className="block h-auto w-full cursor-zoom-in object-contain"
              />
            )}

            {/* Left resize handle */}
            <button
              type="button"
              aria-label="Resize image from left edge"
              onPointerDown={(e) => startResize("left", e)}
              className="no-print absolute top-1/2 left-1.5 z-10 h-12 w-2 -translate-y-1/2 cursor-ew-resize rounded-full bg-black/45 opacity-0 ring-1 ring-white/40 transition group-hover:opacity-100 hover:bg-[var(--accent-primary)]"
            />
            {/* Right resize handle */}
            <button
              type="button"
              aria-label="Resize image from right edge"
              onPointerDown={(e) => startResize("right", e)}
              className="no-print absolute top-1/2 right-1.5 z-10 h-12 w-2 -translate-y-1/2 cursor-ew-resize rounded-full bg-black/45 opacity-0 ring-1 ring-white/40 transition group-hover:opacity-100 hover:bg-[var(--accent-primary)]"
            />

            {/* Live width pill while dragging */}
            {liveWidth !== null && (
              <div className="no-print pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                {liveWidth}%
              </div>
            )}
          </div>

          {/* Bilingual Editable Caption */}
          <figcaption
            className={`mt-1.5 w-full ${
              !caption.trim() ? "print-empty-caption" : ""
            }`}
          >
            <input
              type="text"
              value={caption}
              onChange={(e) => updateAttributes({ caption: e.target.value })}
              placeholder="Add a caption — បន្ថែមចំណងជើងរូបភាព..."
              className="w-full bg-transparent text-center text-xs text-[var(--text-muted)] outline-none transition placeholder:text-[var(--text-muted)]/60 focus:text-[var(--text-primary)]"
              style={{ fontFamily: "var(--font-note-body)" }}
            />
          </figcaption>
        </figure>
      </div>

      {/* Click-to-Zoom Lightbox Portal */}
      {isLightboxOpen &&
        resolvedSrc &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={caption || alt || "Image preview"}
            onClick={() => setIsLightboxOpen(false)}
            className="no-print fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="Close image preview"
              className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <X size={20} weight="bold" />
            </button>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedSrc}
              alt={caption || alt || "Zoomed note image"}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
            />

            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-white/80"
              style={{ fontFamily: "var(--font-note-body)" }}
            >
              {caption && <span className="font-medium text-white">{caption}</span>}
              {storedRecord && storedRecord.width > 0 && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/75">
                  {storedRecord.width} × {storedRecord.height}px •{" "}
                  {formatImageBytes(storedRecord.sizeBytes)}
                </span>
              )}
              <span className="text-[11px] text-white/50">Press Esc to close</span>
            </div>
          </div>,
          document.body
        )}
    </NodeViewWrapper>
  );
}

export const ImageBlock = Node.create({
  name: "imageBlock",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      imageId: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-image-id"),
        renderHTML: (attrs) =>
          attrs.imageId ? { "data-image-id": String(attrs.imageId) } : {},
      },
      src: {
        default: null,
        parseHTML: (el) =>
          el.getAttribute("data-src") ??
          el.querySelector("img")?.getAttribute("src") ??
          null,
        renderHTML: (attrs) =>
          attrs.src ? { "data-src": String(attrs.src) } : {},
      },
      alt: {
        default: "",
        parseHTML: (el) =>
          el.getAttribute("data-alt") ??
          el.querySelector("img")?.getAttribute("alt") ??
          "",
        renderHTML: (attrs) =>
          attrs.alt ? { "data-alt": String(attrs.alt) } : {},
      },
      caption: {
        default: "",
        parseHTML: (el) =>
          el.getAttribute("data-caption") ??
          el.querySelector("figcaption")?.textContent ??
          "",
        renderHTML: (attrs) =>
          attrs.caption ? { "data-caption": String(attrs.caption) } : {},
      },
      widthPercent: {
        default: 100,
        parseHTML: (el) => clampWidth(el.getAttribute("data-width") ?? 100),
        renderHTML: (attrs) => ({
          "data-width": String(clampWidth(attrs.widthPercent)),
        }),
      },
      align: {
        default: "center",
        parseHTML: (el) => normalizeAlign(el.getAttribute("data-align")),
        renderHTML: (attrs) => ({
          "data-align": normalizeAlign(attrs.align),
        }),
      },
    };
  },

  parseHTML() {
    return [
      { tag: 'figure[data-type="image-block"]' },
      {
        tag: "img[src]",
        getAttrs: (el) => {
          if (typeof el === "string") return false;
          const src = el.getAttribute("src");
          if (!src) return false;
          return {
            src,
            alt: el.getAttribute("alt") ?? "",
            caption: el.getAttribute("title") ?? "",
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const src =
      typeof HTMLAttributes["data-src"] === "string"
        ? HTMLAttributes["data-src"]
        : typeof HTMLAttributes["data-image-id"] === "string"
          ? `icetea-image://${HTMLAttributes["data-image-id"]}`
          : "";
    const alt =
      typeof HTMLAttributes["data-caption"] === "string" &&
      HTMLAttributes["data-caption"]
        ? HTMLAttributes["data-caption"]
        : typeof HTMLAttributes["data-alt"] === "string"
          ? HTMLAttributes["data-alt"]
          : "";

    return [
      "figure",
      mergeAttributes(HTMLAttributes, { "data-type": "image-block" }),
      src ? ["img", { src, alt }] : ["span", "Image"],
    ];
  },

  addCommands() {
    return {
      insertImageBlock:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              imageId: attrs.imageId ?? null,
              src: attrs.src ?? null,
              alt: attrs.alt ?? "",
              caption: attrs.caption ?? "",
              widthPercent: clampWidth(attrs.widthPercent ?? 100),
              align: normalizeAlign(attrs.align ?? "center"),
            },
          }),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageBlockView);
  },
});
