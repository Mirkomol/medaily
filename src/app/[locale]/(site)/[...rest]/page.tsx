import { notFound } from "next/navigation";

export const instant = false;

/** Notanish yöllar ham sayt qobig'i ichidagi 404 sahifasini körsatadi. */
export default function UnknownPage() {
  notFound();
}
