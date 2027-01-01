/** Brauzer va serverda ishlatiladi, shuning uchun bu yerda sharp va fs yöq. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MEDIA_SIZES = [800, 1600] as const;

const KEY = /^[0-9a-f]{32}$/;
const SOURCE = /^\/media\/([0-9a-f]{32})-1600\.webp$/;
const FILE = /^[0-9a-f]{32}-(?:800|1600)\.webp$/;

export const isMediaKey = (value: string) => KEY.test(value);
export const isMediaFile = (value: string) => FILE.test(value);

export const mediaSrc = (key: string) => `/media/${key}-1600.webp`;
export const mediaSrcSmall = (key: string) => `/media/${mediaFileSmall(key)}`;
export const mediaFileSmall = (key: string) => `${key}-800.webp`;

/** Saytning öz rasmi bölsa kalitini, aks holda `null` qaytaradi. */
export const mediaKeyOf = (src: unknown) =>
  (typeof src === "string" && SOURCE.exec(src)?.[1]) || null;

/** Kichik rasmning ikkala fayli bir xil: unga srcset kerak emas. */
export const mediaSrcSet = (key: string, width: number) => {
  const [small, large] = MEDIA_SIZES;
  if (width <= small) return undefined;
  return `/media/${key}-${small}.webp ${small}w, /media/${key}-${large}.webp ${Math.min(width, large)}w`;
};
