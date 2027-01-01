import type { MetadataRoute } from "next";

/** Personal app: crawlers only spend the free traffic. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
