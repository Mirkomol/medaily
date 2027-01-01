import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  processImage,
  readMediaFile,
  UnsupportedImageError,
  writeFiles,
} from "./storage";
import { mediaKeyOf, mediaSrc } from "./url";

const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#1f43b5" } });

describe("processImage", () => {
  it("EXIF joylashuvini olib tashlaydi va suratni tög'ri buradi", async () => {
    const input = await photo(2000, 1000)
      .withExif({ IFD3: { GPSLatitude: "41/1 18/1 0/1" } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const image = await processImage(input);

    expect([image.width, image.height]).toEqual([1000, 2000]);
    for (const { data } of image.files) {
      const metadata = await sharp(data).metadata();
      expect(metadata.format).toBe("webp");
      expect(metadata.exif).toBeUndefined();
    }
  });

  it("katta rasmni kichraytiradi, kichigini kattalashtirmaydi", async () => {
    const big = await processImage(await photo(4000, 2000).png().toBuffer());
    expect([big.width, big.height]).toEqual([1600, 800]);

    const small = await processImage(await photo(300, 200).png().toBuffer());
    expect([small.width, small.height]).toEqual([300, 200]);
  });

  it("juda uzun skrinshotni WebP chegarasigacha kichraytiradi", async () => {
    const long = await processImage(await photo(1170, 18000).png().toBuffer());
    expect([long.width, long.height]).toEqual([1065, 16383]);
  });

  it("harakatli GIF kadrlari saqlanadi", async () => {
    const frame = (color: string) =>
      sharp({
        create: { width: 400, height: 9000, channels: 3, background: color },
      })
        .png()
        .toBuffer();
    const gif = await sharp([await frame("red"), await frame("blue")], {
      join: { animated: true },
    })
      .gif()
      .toBuffer();

    const image = await processImage(gif);

    expect([image.width, image.height]).toEqual([400, 9000]);
    expect((await sharp(image.files[0].data).metadata()).pages).toBe(2);
  });

  it("rasm bölmagan fayl va SVG'ni rad etadi", async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>';
    for (const input of ["oddiy matn", svg, ""]) {
      await expect(processImage(Buffer.from(input))).rejects.toThrow(
        UnsupportedImageError,
      );
    }
  });
});

it("fayl saqlanadi, papkadan tashqari nom öqilmaydi", async () => {
  const folder = await mkdtemp(join(tmpdir(), "medaily-"));
  const { key, files } = await processImage(
    await photo(10, 10).png().toBuffer(),
  );
  // Bir rasm ikki joyga birdan qöyilsa, yozishlar bir-biriga xalaqit bermaydi.
  await Promise.all([writeFiles(folder, files), writeFiles(folder, files)]);

  expect(await readdir(folder)).toHaveLength(2);
  expect(await readMediaFile(folder, `${key}-800.webp`)).not.toBeNull();
  expect(await readMediaFile(folder, `${"0".repeat(32)}-800.webp`)).toBeNull();
  expect(await readMediaFile(folder, "../../etc/passwd")).toBeNull();
});

it("faqat saytning öz rasm manzilini taniydi", () => {
  const key = "a".repeat(32);
  expect(mediaKeyOf(mediaSrc(key))).toBe(key);
  expect(mediaKeyOf(`https://example.com${mediaSrc(key)}`)).toBeNull();
  expect(mediaKeyOf(null)).toBeNull();
});
