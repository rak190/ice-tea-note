import { db } from "@/lib/db";
import type { StoredImage } from "@/types";

const MAX_DIMENSION = 1600;
const COMPRESSION_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB guard

const imageMemoryCache = new Map<string, StoredImage>();

function generateImageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `img-${crypto.randomUUID()}`;
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = src;
  });
}

export function clearImageCache(): void {
  imageMemoryCache.clear();
}

export function getCachedImageSync(imageId: string): StoredImage | undefined {
  return imageMemoryCache.get(imageId);
}

export async function resolveImageRecord(
  imageId: string
): Promise<StoredImage | undefined> {
  const cached = imageMemoryCache.get(imageId);
  if (cached) return cached;

  const fromDb = await db.images.get(imageId);
  if (fromDb) {
    imageMemoryCache.set(imageId, fromDb);
  }
  return fromDb;
}

export function formatImageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function compressAndStoreImage(file: File): Promise<StoredImage> {
  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("Only image files (PNG, JPG, WebP, GIF, SVG) are supported.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is larger than 20 MB. Please choose a smaller image.");
  }

  const now = Date.now();
  const id = generateImageId();
  const name = file.name?.trim() || `pasted-image-${now}.webp`;

  // Preserve animated GIFs and vector SVGs directly without rasterizing
  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    const dataUrl = await readFileAsDataUrl(file);
    let width = 0;
    let height = 0;
    try {
      const img = await loadImageElement(dataUrl);
      width = img.naturalWidth || 0;
      height = img.naturalHeight || 0;
    } catch {
      // Keep 0x0 if vector has no intrinsic dimensions
    }
    const record: StoredImage = {
      id,
      name,
      mimeType: file.type,
      dataUrl,
      width,
      height,
      sizeBytes: estimateDataUrlBytes(dataUrl),
      createdAt: now,
    };
    await db.images.put(record);
    imageMemoryCache.set(record.id, record);
    return record;
  }

  // Raster images: decode -> resize proportionally to <= 1600px -> encode WebP/JPEG
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalWidth = img.naturalWidth || 1;
    const naturalHeight = img.naturalHeight || 1;

    const longestSide = Math.max(naturalWidth, naturalHeight);
    const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser canvas context is unavailable.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    let mimeType = "image/webp";
    let dataUrl = canvas.toDataURL("image/webp", COMPRESSION_QUALITY);

    // Fallback to JPEG if browser does not support WebP canvas encoding
    if (!dataUrl.startsWith("data:image/webp")) {
      mimeType = "image/jpeg";
      dataUrl = canvas.toDataURL("image/jpeg", COMPRESSION_QUALITY);
    }

    const record: StoredImage = {
      id,
      name,
      mimeType,
      dataUrl,
      width: targetWidth,
      height: targetHeight,
      sizeBytes: estimateDataUrlBytes(dataUrl),
      createdAt: now,
    };

    await db.images.put(record);
    imageMemoryCache.set(record.id, record);
    return record;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
