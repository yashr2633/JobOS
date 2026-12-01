/**
 * The single navigation definition.
 *
 * The desktop rail (`Sidebar`) and the mobile bottom bar (`MobileNav`) both read
 * this list, so a destination can never appear in one and be missing from the
 * other — which is how a route becomes unreachable on a phone.
 *
 * Track My Jobs is deliberately absent and its route was NOT removed:
 * `/track-my-jobs` is a secondary detail route for genuine exceptions
 * (unresolved employer, held evidence), reached from the Gmail scan module. It
 * remains in `PROTECTED_PREFIXES` in `lib/supabase/middleware.ts`.
 */

export interface NavItem {
  href: string;
  label: string;
  /** Shorter label for the mobile bar, where horizontal room is scarce. */
  shortLabel: string;
  exact: boolean;
  icon: React.ReactNode;
  /**
   * Extra route prefixes this item owns, so a redirect or a stale link still
   * highlights the right destination instead of leaving nothing active.
   */
  alsoActiveFor?: readonly string[];
}

const ICON_CLASS = "h-[18px] w-[18px]";

function DashboardIcon() {
  return (
    <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
    </svg>
  );
}

function ApplicationsIcon() {
  return (
    <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0" />
    </svg>
  );
}

function ResumeIcon() {
  return (
    <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 0 1 0 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.49l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.49l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Home", exact: true, icon: <DashboardIcon /> },
  { href: "/jobs", label: "Find jobs", shortLabel: "Find jobs", exact: false,
    icon: <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path strokeLinecap="round" d="m16 16 5 5" /></svg> },
  {
    href: "/applications",
    label: "Track My Application",
    // "Applications", not "Jobs": the destination IS the Applications page, and a
    // different word on mobile implied a second, separate area of the product.
    // It fits at 375px because the bar has four evenly-sized targets.
    shortLabel: "Applications",
    exact: false,
    icon: <ApplicationsIcon />,
  },
  {
    href: "/resumes",
    label: "Resume Match",
    shortLabel: "Match",
    exact: false,
    icon: <ResumeIcon />,
    alsoActiveFor: ["/resume-match"],
  },
  {
    href: "/resume-builder",
    label: "Resume & Cover Letter Templates",
    shortLabel: "Templates",
    exact: false,
    icon: <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true"><rect x="3" y="3" width="7" height="18" rx="1.5" /><rect x="14" y="3" width="7" height="18" rx="1.5" /><path strokeLinecap="round" d="M5.5 7h2m-2 4h2m9-4h2m-2 4h2" /></svg>,
    alsoActiveFor: ["/cover-letter"],
  },
  {
    href: "/profile",
    label: "Profile",
    shortLabel: "Profile",
    exact: false,
    icon: <SettingsIcon />,
    alsoActiveFor: ["/settings"],
  },
];

export const CAREER_TOOL_LINKS = [
  { href: "/resumes", label: "Resume Match" },
  { href: "/resume-builder", label: "Resume Templates" },
  { href: "/cover-letter", label: "Cover Letter Templates" },
  { href: "/recruiters", label: "Recruiter Outreach" },
  { href: "/settings/alerts", label: "Job Alerts" },
] as const;

/** Whether a nav item owns the current path. Shared so both bars agree. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.exact ? pathname === item.href : pathname.startsWith(item.href)) {
    return true;
  }
  return (item.alsoActiveFor ?? []).some((prefix) => pathname.startsWith(prefix));
}
