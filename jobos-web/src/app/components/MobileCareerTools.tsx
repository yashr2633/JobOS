import Link from "next/link";
import { CAREER_TOOL_LINKS } from "./navItems";

const descriptions = {
  "/recruiters": "Explore 3,000+ HR and recruiter contacts and prepare a direct introduction.",
  "/resumes": "See how your resume fits a job description.",
  "/resume-builder": "Create an ATS-friendly resume.",
  "/cover-letter": "Prepare a professional cover letter.",
  "/settings/alerts": "Get notified about relevant jobs.",
} satisfies Record<(typeof CAREER_TOOL_LINKS)[number]["href"], string>;

const orderedTools = [...CAREER_TOOL_LINKS].sort((a, b) => Number(b.href === "/recruiters") - Number(a.href === "/recruiters"));

export default function MobileCareerTools({ publicHome = false }: { publicHome?: boolean }) {
  return (
    <section aria-labelledby="mobile-career-tools" className="mx-auto mb-6 w-full max-w-xl px-1 md:hidden">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="mobile-career-tools" className="text-lg font-semibold text-text">Career tools</h2>
        {publicHome && <Link href="/signup" className="rounded-md border border-border px-3 py-2 text-sm font-semibold text-text">Create account</Link>}
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {orderedTools.map(tool => (
          <li key={tool.href} className={tool.href === "/recruiters" ? "col-span-2" : undefined}>
            <Link href={tool.href} prefetch={false}
              className="flex h-full min-h-20 flex-col justify-center gap-1 rounded-lg border border-border bg-surface px-3 py-2.5 text-text">
              <span className="text-sm font-semibold leading-tight">{tool.label} <span aria-hidden="true">→</span></span>
              <span className="text-xs leading-snug text-text-secondary">{descriptions[tool.href]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
