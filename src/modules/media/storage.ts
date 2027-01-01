import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { isMediaFile, MEDIA_SIZES } from "./url";

const MAX_PIXELS = 50_000_000;
/** WebP bundan baland rasmni saqlay olmaydi (masalan, uzun skrinshot). */
const MAX_HEIGHT = 16_383;
const ALLOWED = new Set(["jpeg", "png", "webp", "gif", "heif"]);

export class UnsupportedImageError extends Error {}

export type ProcessedImage = {
  key: string;
  width: number;
  height: number;
  files: { name: string; data: Buffer }[];
};

/**
 * Rasm doim qayta kodlanadi: EXIF (joylashuv, qurilma) va rasm ichiga
 * yashirilgan begona ma'lumot saqlanmaydi.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  try {
    const options = { limitInputPixels: MAX_PIXELS, animated: true };
    const { format, pages = 1 } = await sharp(input, options).metadata();
    if (!format || !ALLOWED.has(format)) throw new UnsupportedImageError();

    const key = createHash("sha256").update(input).digest("hex").slice(0, 32);
    const files: ProcessedImage["files"] = [];
    let size = { width: 0, height: 0 };

    for (const width of MEDIA_SIZES) {
      const image = sharp(input, options);
      // Burilish belgisi faqat oddiy suratlarda uchraydi.
      if (pages === 1) image.autoOrient();
      const { data, info } = await image
        .resize({
          width,
          height: MAX_HEIGHT,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });
      files.push({ name: `${key}-${width}.webp`, data });
      size = { width: info.width, height: info.pageHeight ?? info.height };
    }
    return { key, ...size, files };
  } catch (error) {
    if (error instanceof UnsupportedImageError) throw error;
    throw new UnsupportedImageError("Rasmni öqib bölmadi", { cause: error });
  }
}

export async function writeFiles(
  folder: string,
  files: ProcessedImage["files"],
) {
  await mkdir(folder, { recursive: true });
  for (const { name, data } of files) {
    // Yarim yozilgan fayl öquvchiga körinmasligi uchun avval vaqtinchalik nom.
    const temporary = join(folder, `.${name}.${randomUUID()}.tmp`);
    await writeFile(temporary, data);
    await rename(temporary, join(folder, name));
  }
}

export async function readMediaFile(folder: string, name: string) {
  if (!isMediaFile(name)) return null;
  try {
    return await readFile(join(folder, name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
