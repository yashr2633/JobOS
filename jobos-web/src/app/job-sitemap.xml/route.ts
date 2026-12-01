import { getCachedCatalog } from "@/lib/jobs/cachedCatalog";
import { opportunitySitemap } from "@/lib/seo/jobs";
import { catalogJobLocations } from "@/lib/seo/jobCities";
import { SITE_ORIGIN } from "@/lib/seo/metadata";

import { buildJobCollections, collectionPath, MIN_COLLECTION_JOBS } from "@/lib/seo/jobCollections";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const catalog = await getCachedCatalog();
    if (!catalog.jobs.length && catalog.warnings.length) throw new Error("Sources unavailable");
    const now = Date.now();
    const urls = new Set(opportunitySitemap(catalog.jobs, now));
    for (const city of catalogJobLocations(catalog.jobs, now)) urls.add(`${SITE_ORIGIN}/locations/${city.slug}`);
    for (const item of buildJobCollections(catalog.jobs, now)) {
      if (item.jobs.length >= MIN_COLLECTION_JOBS) urls.add(SITE_ORIGIN + collectionPath(item));
    }
    const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(url => `<url><loc>${escape(url)}</loc></url>`).join("")}</urlset>`;
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300, must-revalidate" } });
  } catch {
    // Never replace a healthy sitemap with an empty successful response on outage.
    return new Response("Job sources could not be checked. Please retry.", { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
  }
}
