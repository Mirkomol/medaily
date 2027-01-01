import { readImage } from "@/modules/media/service";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/media/[file]">,
) {
  const image = await readImage((await params).file);
  if (!image) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(image), {
    headers: {
      "content-type": "image/webp",
      // Fayl nomi mazmunga bog'liq: bir nom ostida boshqa rasm chiqmaydi.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
