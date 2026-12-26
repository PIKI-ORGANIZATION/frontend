import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://dpp-piki.org"
  ).replace(/\/+$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/portal", "/dashboard", "/api/*"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
