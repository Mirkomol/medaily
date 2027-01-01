import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { readCoverJpeg } from "@/modules/media/service";
import { SHARE_SIZE } from "@/shared/seo";
import { withoutEmoji } from "./content/text";

const COVER_WIDTH = 400;
const MAX_TITLE = 140;

const font = (path: string) =>
  readFile(join(process.cwd(), "node_modules/@fontsource", path));

/** Har yozuv alohida nom oladi: bir nomda faqat bitta fayl ishlatiladi. */
const loadFonts = () =>
  Promise.all([
    font("literata/files/literata-latin-600-normal.woff"),
    font("literata/files/literata-latin-ext-600-normal.woff"),
    font("literata/files/literata-cyrillic-600-normal.woff"),
    font("literata/files/literata-cyrillic-ext-600-normal.woff"),
    font("onest/files/onest-latin-500-normal.woff"),
    font("onest/files/onest-latin-ext-500-normal.woff"),
    font("onest/files/onest-cyrillic-500-normal.woff"),
    font("onest/files/onest-cyrillic-ext-500-normal.woff"),
  ]);

const family = (name: string) => [0, 1, 2, 3].map((n) => `${name} ${n}`);
const FAMILIES = [...family("Literata"), ...family("Onest")];
const SERIF = family("Literata").join(", ");
const SANS = family("Onest").join(", ");

type Card = {
  title: string;
  /** Pastdagi yozuvlar: sana, mavzu. */
  notes: string[];
  /** Nashr kuni: oy kunlari orasida baland chiziq bilan belgilanadi. */
  day: { number: number; monthLength: number } | null;
  coverKey: string | null;
};

const titleSize = (length: number) => {
  if (length <= 40) return 84;
  return length <= 80 ? 68 : 54;
};

/** Chizish sekin, shuning uchun natija mazmuni böyicha eslab qolinadi. */
export async function drawShareImage(card: Card): Promise<Uint8Array> {
  "use cache";
  cacheLife("max");

  const [fonts, cover] = await Promise.all([
    loadFonts(),
    card.coverKey
      ? readCoverJpeg(card.coverKey, {
          width: COVER_WIDTH,
          height: SHARE_SIZE.height,
        })
      : null,
  ]);
  const text = withoutEmoji(card.title);
  const title =
    text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE).trimEnd()}…` : text;

  const response = new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#ffffff",
        color: "#16181d",
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: SERIF,
            fontSize: titleSize(title.length) * (cover ? 0.8 : 1),
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {card.day && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
              {Array.from({ length: card.day.monthLength }, (_, index) => {
                const isPostDay = index + 1 === card.day?.number;
                return (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: oy kunlari tartibi özgarmaydi
                    key={index}
                    style={{
                      flex: 1,
                      height: isPostDay ? 56 : 18,
                      background: isPostDay ? "#1f43b5" : "#c6ccd9",
                    }}
                  />
                );
              })}
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginTop: 28,
              fontFamily: SANS,
              fontSize: 28,
              color: "#5a6070",
            }}
          >
            <div style={{ fontFamily: SERIF, fontSize: 40, color: "#16181d" }}>
              medaily
            </div>
            <div style={{ display: "flex", gap: 32 }}>
              {card.notes.map((note) => (
                <div key={note}>{note}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {cover && (
        // biome-ignore lint/performance/noImgElement: rasm ichiga chiziladi
        <img
          src={`data:image/jpeg;base64,${cover.toString("base64")}`}
          alt=""
          width={COVER_WIDTH}
          height={SHARE_SIZE.height}
        />
      )}
    </div>,
    {
      ...SHARE_SIZE,
      fonts: FAMILIES.map((name, index) => ({ name, data: fonts[index] })),
    },
  );
  return new Uint8Array(await response.arrayBuffer());
}
