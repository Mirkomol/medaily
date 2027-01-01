import { recordView } from "@/modules/analytics/service";
import { getAdmin } from "@/modules/auth/session";

/** Javob doim bir xil: sanalgan-sanalmagani tashqariga bildirilmaydi. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/views/[id]">,
) {
  const { id } = await params;
  // Boshqa sayt öquvchining brauzeri orqali sonni oshira olmasin.
  const isOwnPage = request.headers.get("sec-fetch-site") === "same-origin";
  if (isOwnPage && /^[1-9]\d{0,8}$/.test(id) && !(await getAdmin())) {
    recordView(Number(id), request.headers);
  }
  return new Response(null, { status: 204 });
}
