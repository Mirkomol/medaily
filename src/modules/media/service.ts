import "server-only";
import { readEnv } from "@/shared/config/env";
import { getDatabase } from "@/shared/db/client";
import { media } from "./schema";
import { processImage, readMediaFile, writeFiles } from "./storage";
import { mediaSrc } from "./url";

export async function saveImage(input: Buffer) {
  const { key, width, height, files } = await processImage(input);
  await writeFiles(readEnv().MEDIA_PATH, files);
  getDatabase()
    .insert(media)
    .values({ key, width, height })
    .onConflictDoNothing()
    .run();
  return { key, src: mediaSrc(key), width, height };
}

export const readImage = (name: string) =>
  readMediaFile(readEnv().MEDIA_PATH, name);
