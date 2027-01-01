const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const SAFE_SCHEMES = new Set(["http", "https", "mailto", "tel"]);

/**
 * Muharrir va server bitta qoidani ishlatadi: aks holda muharrir qabul qilgan
 * havola sabab butun post saqlanmay qoladi.
 */
export function isSafeLink(url: unknown): boolean {
  if (typeof url !== "string") return false;
  // Brauzer manzil ichidagi bösh va boshqaruv belgilarini tashlab öqiydi.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: aynan shu belgilar olib tashlanadi
  const scheme = SCHEME.exec(url.replace(/[\u0000-\u0020]/g, ""))?.[1];
  return !scheme || SAFE_SCHEMES.has(scheme.toLowerCase());
}
