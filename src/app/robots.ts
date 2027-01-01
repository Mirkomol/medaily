import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { absoluteUrl } from "@/shared/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await io();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
