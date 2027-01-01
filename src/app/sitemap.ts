import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/modes", "/developers", "/night", "/astra", "/astra/say"].map((p) => ({ url: `https://aether-yrs.vercel.app${p}` }));
}
