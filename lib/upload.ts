"use client";
import { upload } from "@vercel/blob/client";

/** Uploads a file straight from the browser to Blob storage and returns its public URL. */
export async function uploadFile(file: File | Blob, name: string, onProgress?: (pct: number) => void) {
  const safe = name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60) || "file";
  const blob = await upload(`uploads/${safe}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    onUploadProgress: (e) => onProgress?.(e.percentage),
  });
  return blob.url;
}
