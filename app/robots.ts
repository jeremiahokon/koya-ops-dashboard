import type { MetadataRoute } from "next";

// Internal dashboard behind Basic Auth: nothing here should be indexed.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
