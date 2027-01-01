/**
 * Saytga yöl faqat Cloudflare orqali, haqiqiy manzilni u yozadi. Usiz (uyda
 * yoki ishlab chiqishda) Next.js qöygan manzil olinadi. Hech qayerga yozilmaydi.
 */
export const clientIp = (headers: Headers) =>
  headers.get("cf-connecting-ip") ??
  headers.get("x-forwarded-for")?.split(",")[0].trim() ??
  "";
