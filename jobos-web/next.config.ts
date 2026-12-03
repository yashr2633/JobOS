import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next 16 streams async metadata into <body> for some requests. Public job
  // detail metadata and the page already share a cached employer lookup; wait
  // for the metadata so canonical/robots are consistently in the initial
  // <head>, irrespective of crawler user-agent or Netlify cache variant.
  htmlLimitedBots: /.*/,
  // Public job browsing opts in via page metadata. Personal and API routes stay closed.
  async headers() {
    return ["api", "auth", "admin", "applications", "jobs/internal", "jobs/applied", "resume-match", "resumes", "resume-builder", "cover-letter", "settings", "track-my-jobs", "login", "signup", "profile", "employer", "gmail"].map(segment => ({
      source: `/${segment}/:path*`,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
    }));
  },
  async redirects() {
    // Consolidate public pages on the existing HTTPS www production origin.
    // The Netlify default hostname still serves duplicate public HTML. Limit
    // redirects to known public routes; preserve OAuth, API and account flows
    // (including auth cookies and code/error exchanges on the old hosts).
    return ["/", "/privacy-policy", "/terms", "/refund-policy", "/contact", "/jobs", "/about", "/features/:slug", "/opportunities", "/opportunities/:id", "/locations/:city", "/job-search", "/job-search/:slug", "/job-alerts", "/guides", "/guides/:slug", "/robots.txt", "/sitemap.xml", "/job-sitemap.xml", "/favicon.ico", "/icon.png", "/apple-icon.png", "/brand-mark.svg", "/opengraph-image"].map(source => ({
      source,
      has: [{ type: "host" as const, value: "jobtrackos\\.(?:vercel|netlify)\\.app" }],
      missing: [{ type: "query" as const, key: "code" }, { type: "query" as const, key: "error" }, { type: "header" as const, key: "cookie", value: ".*sb-[^=;]+-auth-token.*" }],
      destination: `https://www.jobtrackos.online${source}`,
      permanent: true,
    }));
  },
};

export default nextConfig;
