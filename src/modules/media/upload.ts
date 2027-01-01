import { MAX_UPLOAD_BYTES } from "./url";

/** Brauzer tomoni: rasmni yuboradi. Xato bölsa, uning kodini qaytaradi. */
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif";

export type UploadedImage = {
  key: string;
  src: string;
  width: number;
  height: number;
};

const ERRORS = ["signedOut", "tooLarge", "unsupported"] as const;
export type UploadError = (typeof ERRORS)[number] | "failed";

export async function uploadImage(
  file: File,
): Promise<{ image: UploadedImage } | { error: UploadError }> {
  if (file.size > MAX_UPLOAD_BYTES) return { error: "tooLarge" };
  try {
    const response = await fetch("/api/media", { method: "POST", body: file });
    const data = await response.json();
    if (response.ok) return { image: data };
    return { error: ERRORS.find((code) => code === data.error) ?? "failed" };
  } catch {
    return { error: "failed" };
  }
}
