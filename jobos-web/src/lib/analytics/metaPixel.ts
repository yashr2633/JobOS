"use client";

export const META_PIXEL_ID = "2602019543609898";
export const MARKETING_CONSENT_KEY = "jobtrackos_marketing_consent_v1";
export const MARKETING_CONSENT_EVENT = "jobtrackos:marketing-consent";
const REGISTRATION_KEY = "jobtrackos_meta_registration_v1";
const OAUTH_KEY = "jobtrackos_meta_signup_intent_v1";
const SAFE_SIGNUP_DESTINATIONS = new Set([
  "/", "/jobs", "/recruiters", "/resumes", "/resume-match", "/resume-builder",
  "/cover-letter", "/applications", "/settings/alerts", "/profile",
]);
type Pixel = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: Pixel;
  loaded?: boolean;
  version?: string;
};
declare global {
  interface Window { fbq?: Pixel; _fbq?: Pixel }
}
let initialized = false;
let lastPage = "";
let currentJob = "";
let jobPage = "";
const viewedJobs = new Set<string>();

export function marketingConsent(): "granted" | "denied" | null {
  if (typeof window === "undefined") return null;
  try {
    const value = localStorage.getItem(MARKETING_CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch { return null; }
}

export function privacySignal(): boolean {
  return typeof navigator !== "undefined" && (navigator.doNotTrack === "1"
    || !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
}

/** Pixel includes the document URL. Never run it on credential or private-data URLs. */
export function permittedPixelPage(url: URL): boolean {
  if (url.hash || !/^(\/|\/jobs|\/plans|\/signup|\/about|\/terms|\/privacy-policy|\/job-search|\/opportunities(?:\/[^/]+)?|\/jobs\/alert\/[^/]+|\/locations\/[^/]+|\/features\/[^/]+|\/guides(?:\/[^/]+)?)$/.test(url.pathname)) return false;
  const jobSearch = /^(\/|\/jobs|\/job-search|\/opportunities|\/locations\/[^/]+)$/.test(url.pathname);
  const publicText = (value: string, limit: number) => value.length <= limit
    && !/[@<>]|https?:|\d(?:[\s().+-]*\d){7}/i.test(value)
    && (!value || /^[\p{L}\p{N}\p{M}\s&/+.#(),'-]+$/u.test(value));
  const choices: Record<string, readonly string[]> = {
    experience: ["", "entry", "0", "1", "2", "3", "5", "10", "unknown"],
    mode: ["", "Remote", "Hybrid", "On-site"],
    employment: ["", "Full Time", "Part Time", "Internship", "Contract"],
    salary: ["", "300000", "500000", "600000", "1000000"],
    days: ["", "1", "3", "7", "14", "30", "90", "180"],
    qualification: ["", "BBA", "BCom", "MBA", "BTech", "Graduate"],
    assistant: ["", "1"],
  };
  for (const [key, value] of url.searchParams) {
    if (/^(utm_(source|medium|campaign|content|term)|fbclid|fbp_debug|test_event_code)$/.test(key)) {
      if (value.length > 200 || !/^[a-zA-Z0-9_.~-]*$/.test(value)) return false;
    } else if (url.pathname === "/signup" && key === "next") {
      // The Pixel includes the browser URL. Allow only known static feature
      // destinations, with no nested queries, account identifiers or fragments.
      if (!SAFE_SIGNUP_DESTINATIONS.has(value)) return false;
    } else if (jobSearch && ["q", "company", "location"].includes(key)) {
      if (!publicText(value, key === "q" ? 120 : 100)) return false;
    } else if (jobSearch && Object.hasOwn(choices, key)) {
      if (!choices[key].includes(value)) return false;
    } else if (jobSearch && key === "job") {
      if (!/^[a-zA-Z0-9:_-]{1,150}$/.test(value)) return false;
    } else if (jobSearch && key === "jobSource") {
      // Only public listing URLs: no nested credentials, queries or fragments.
      try {
        const source = new URL(value);
        if (value.length > 500 || source.protocol !== "https:" || source.username || source.password
          || source.port || source.search || source.hash
          || !/^(jobs\.lever\.co|jobs\.ashbyhq\.com|(?:boards|job-boards|boards-api)\.greenhouse\.io|(?:jobs|careers)\.smartrecruiters\.com|himalayas\.app)$/.test(source.hostname)
          || !/^\/[a-zA-Z0-9/_.,~-]*$/.test(decodeURIComponent(source.pathname))) return false;
      } catch { return false; }
    } else return false;
  }
  return true;
}

function permitted(): boolean {
  return typeof window !== "undefined" && marketingConsent() === "granted"
    && !privacySignal() && permittedPixelPage(new URL(location.href));
}

function pixel(): Pixel | undefined {
  if (!permitted()) return;
  if (!window.fbq) {
    const queue: Pixel = Object.assign((...args: unknown[]) => {
      if (queue.callMethod) queue.callMethod(...args);
      else queue.queue.push(args);
    }, { queue: [] as unknown[][] });
    queue.push = queue;
    queue.loaded = true;
    queue.version = "2.0";
    window.fbq = queue;
    window._fbq ??= queue;
  }
  if (!initialized) {
    window.fbq("consent", "revoke");
    window.fbq("set", "autoConfig", false, META_PIXEL_ID);
    window.fbq("init", META_PIXEL_ID);
    initialized = true;
    if (!document.querySelector('script[src="https://connect.facebook.net/en_US/fbevents.js"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      // The real SDK pauses queue processing at the initial revoke. Resume
      // only after it has loaded and the current permission is checked again.
      script.onload = () => {
        try {
          window.fbq?.("consent", permitted() ? "grant" : "revoke");
        } catch { /* Vendor failures must not affect navigation. */ }
      };
      document.head.appendChild(script);
    }
  }
  window.fbq("consent", "grant");
  return window.fbq;
}

function track(event: "PageView" | "ViewContent" | "CompleteRegistration", properties = {}): boolean {
  try {
    const send = pixel();
    if (!send) return false;
    // Target this dataset explicitly, even if another pixel is added in the future.
    send("trackSingle", META_PIXEL_ID, event, properties);
    return true;
  } catch { return false; }
}

export function syncMetaPixel() {
  try { syncPermittedEvents(); } catch { /* Tracking must never interrupt the product. */ }
}

function syncPermittedEvents() {
  if (!permitted()) {
    if (initialized) window.fbq?.("consent", "revoke");
    if (marketingConsent() !== "granted" || privacySignal()) {
      // Discard events awaiting SDK download instead of sending them after
      // permission is later restored.
      if (window.fbq?.queue) {
        window.fbq.queue = window.fbq.queue.filter(command =>
          command[0] !== "trackSingle" && !(command[0] === "consent" && command[1] === "grant"));
      }
      lastPage = "";
      viewedJobs.clear();
      try { sessionStorage.removeItem(REGISTRATION_KEY); sessionStorage.removeItem(OAUTH_KEY); } catch {}
    }
    return;
  }
  const page = location.pathname;
  if (page !== lastPage && track("PageView")) {
    lastPage = page;
    viewedJobs.clear();
  }
  if (currentJob && jobPage === page && !viewedJobs.has(currentJob)
    && track("ViewContent", { content_type: "product", content_ids: [currentJob], content_category: "Job" })) {
    viewedJobs.add(currentJob);
  }
  try {
    const expires = Number(sessionStorage.getItem(REGISTRATION_KEY));
    if (expires && expires > Date.now() && track("CompleteRegistration")) sessionStorage.removeItem(REGISTRATION_KEY);
    else if (expires && expires <= Date.now()) sessionStorage.removeItem(REGISTRATION_KEY);
  } catch {}
}

export function setMarketingConsent(value: "granted" | "denied") {
  try { localStorage.setItem(MARKETING_CONSENT_KEY, value); } catch { return; }
  syncMetaPixel();
  window.dispatchEvent(new Event(MARKETING_CONSENT_EVENT));
}

export function metaJobView(id: string | null) {
  // Accept only bounded public listing identifiers, never titles, email or profile data.
  currentJob = id && /^[a-zA-Z0-9:_-]{1,150}$/.test(id) ? id : "";
  jobPage = typeof location === "undefined" ? "" : location.pathname;
  syncMetaPixel();
}

export function metaRegistrationComplete(userId: string) {
  if (marketingConsent() !== "granted" || privacySignal()) return;
  try {
    const key = "jobtrackos_meta_registered:" + userId;
    if (!userId || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    sessionStorage.setItem(REGISTRATION_KEY, String(Date.now() + 5 * 60_000));
  } catch { return; }
  syncMetaPixel();
}

export function metaSignupIntent(start: boolean) {
  try {
    if (start && marketingConsent() === "granted" && !privacySignal()) {
      sessionStorage.setItem(OAUTH_KEY, String(Date.now()));
    } else sessionStorage.removeItem(OAUTH_KEY);
  } catch {}
}

/** A returning Google account must never be counted as a new registration. */
export function consumeMetaSignupIntent(createdAt: string, userId: string) {
  try {
    const started = Number(sessionStorage.getItem(OAUTH_KEY));
    sessionStorage.removeItem(OAUTH_KEY);
    const created = Date.parse(createdAt);
    if (started > 0 && Date.now() - started < 30 * 60_000 && created >= started && created <= Date.now()) {
      metaRegistrationComplete(userId);
    }
  } catch {}
}

export function hasMetaSignupIntent(): boolean {
  try { return !!sessionStorage.getItem(OAUTH_KEY); } catch { return false; }
}
