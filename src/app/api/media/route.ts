import { getAdmin } from "@/modules/auth/session";
import { saveImage } from "@/modules/media/service";
import { UnsupportedImageError } from "@/modules/media/storage";
import { MAX_UPLOAD_BYTES } from "@/modules/media/url";

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/** Rasm baytlari sörov tanasida tög'ridan-tög'ri keladi. */
export async function POST(request: Request) {
  // Ruxsat tanani öqishdan oldin tekshiriladi.
  if (!(await getAdmin())) return fail("signedOut", 401);

  const size = Number(request.headers.get("content-length"));
  if (!size) return fail("unsupported", 411);
  if (size > MAX_UPLOAD_BYTES) return fail("tooLarge", 413);

  try {
    const image = await saveImage(Buffer.from(await request.arrayBuffer()));
    return Response.json(image, { status: 201 });
  } catch (error) {
    if (error instanceof UnsupportedImageError) return fail("unsupported", 415);
    console.error(error);
    return fail("failed", 500);
  }
}
