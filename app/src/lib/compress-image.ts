import type { CompressedImage } from "@integrations/schemas";

const TARGET_MAX_KB = 380;
const MAX_DIMENSION = 1280;

function estimateDataUrlKb(dataUrl: string): number {
  const base64Length = dataUrl.length - (dataUrl.indexOf(",") + 1);
  return Math.max(1, Math.round((base64Length * 0.75) / 1024));
}

function loadBitmap(source: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const isBlob = typeof source !== "string";
    const url = isBlob ? URL.createObjectURL(source) : source;
    img.onload = () => {
      if (isBlob) URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      if (isBlob) URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function isVideoElement(src: unknown): src is HTMLVideoElement {
  return (
    typeof src === "object" &&
    src !== null &&
    "videoWidth" in src &&
    "videoHeight" in src
  );
}

/**
 * Client-side image compression strictly down to <= 380 KB (target 200-400 KB, docs/ARCHITECTURE.md).
 * Runs entirely in browser Canvas before sending to /api/recognize.
 */
export async function compressToFridgePhoto(
  source: File | Blob | string | HTMLVideoElement,
  shelfIndex: number
): Promise<{ photo: CompressedImage; originalKb: number }> {
  let width: number;
  let height: number;
  let drawTarget: HTMLImageElement | HTMLVideoElement;
  let originalKb = 0;

  if (isVideoElement(source)) {
    width = source.videoWidth || 1280;
    height = source.videoHeight || 960;
    drawTarget = source;
    originalKb = Math.round((width * height * 0.5) / 1024);
  } else {
    if (source instanceof Blob) {
      originalKb = Math.max(1, Math.round(source.size / 1024));
    }
    const img = await loadBitmap(source);
    width = img.naturalWidth || 1280;
    height = img.naturalHeight || 960;
    drawTarget = img;
    if (!originalKb) originalKb = Math.round((width * height * 0.4) / 1024);
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
  let targetW = Math.max(320, Math.round(width * scale));
  let targetH = Math.max(240, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D недоступен");

  let quality = 0.82;
  let dataUrl = "";
  let sizeKb = 9999;

  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.drawImage(drawTarget, 0, 0, targetW, targetH);
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    sizeKb = estimateDataUrlKb(dataUrl);
    if (sizeKb <= TARGET_MAX_KB) break;
    if (quality > 0.52) {
      quality -= 0.12;
    } else {
      targetW = Math.round(targetW * 0.82);
      targetH = Math.round(targetH * 0.82);
    }
  }

  return {
    originalKb,
    photo: {
      id: `shelf-${shelfIndex}-${Date.now()}`,
      dataUrl,
      mimeType: "image/jpeg",
      sizeKb,
      shelfIndex,
    },
  };
}
