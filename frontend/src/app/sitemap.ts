import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
// Server-side API address (Docker service name in production).
const apiUrl = (
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000"
).replace(/\/$/, "");

async function slugs(path: string): Promise<string[]> {
  try {
    const res = await fetch(`${apiUrl}${path}?page_size=100`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const rows = Array.isArray(data) ? data : data.results || [];
    return rows.map((r: { slug: string }) => r.slug).filter(Boolean);
  } catch {
    return []; // sitemap still lists the static pages
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/policies`, changeFrequency: "monthly", priority: 0.5 },
  ];
  const [products, bundles] = await Promise.all([
    slugs("/api/products/"),
    slugs("/api/bundles/"),
  ]);
  return [
    ...staticPages,
    ...products.map((slug) => ({
      url: `${siteUrl}/product/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...bundles.map((slug) => ({
      url: `${siteUrl}/bundle/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
