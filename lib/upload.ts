"use client";

/** Cloudinary's free plan caps videos at 100 MB; keep a margin for slow phone networks. */
export const MAX_UPLOAD_MB = 60;

/** Uploads a file straight from the browser to Cloudinary and returns its public URL. */
export async function uploadFile(file: File | Blob, name: string, onProgress?: (pct: number) => void): Promise<string> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`Files must be under ${MAX_UPLOAD_MB} MB.`);
  const sign = await fetch("/api/upload", { method: "POST" }).then((r) => r.json());
  if (!sign.signature) throw new Error(sign.error ?? "Upload failed.");

  const form = new FormData();
  form.append("file", file, name);
  form.append("api_key", sign.apiKey);
  form.append("timestamp", String(sign.timestamp));
  form.append("signature", sign.signature);
  form.append("folder", sign.folder);
  form.append("allowed_formats", sign.allowed_formats);

  // XMLHttpRequest (not fetch) so we can show upload progress.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloud}/auto/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.((e.loaded / e.total) * 100);
    xhr.onload = () => {
      const res = JSON.parse(xhr.responseText || "{}");
      if (xhr.status < 300 && res.secure_url) resolve(res.secure_url);
      else reject(new Error(res.error?.message ?? "Upload failed."));
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
    xhr.send(form);
  });
}
