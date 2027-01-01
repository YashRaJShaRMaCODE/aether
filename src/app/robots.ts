import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/chat", "/keys", "/usage", "/admin", "/s/"] }, sitemap: "https://aether-yrs.vercel.app/sitemap.xml" };
}
