/**
 * Dashboard — the command centre.
 *
 * Two kinds of number live on this page and they are kept structurally apart:
 *
 *   REPORTING   Applications in the selected window, counted from rows of the
 *               `applications` table by `computeWindowReport`. That function
 *               takes no message counter as input, so `messagesListed`,
 *               `messagesDeduplicated`, `messagesFresh` and `messagesSeen`
 *               cannot reach a KPI even by accident. A repeated scan of the same
 *               window therefore still reports the COMPLETE set for that window:
 *               0 fresh messages and 22 applications in the window is
 *               Total Applications = 22.
 *
 *   SCANNING    What one Gmail scan read and changed, reported by the scan
 *               module below in its own labelled panel.
 *
 * The reporting window is a URL search param (`?window=30d`), so refresh,
 * back/forward and shared links all report the same period. Its default is
 * recovered from the latest COMPLETED scan's persisted bounds, and falls back to
 * the 30-day default when no scan has completed.
 *
 * Every read is settled separately: one failure must not blank the page, and an
 * unknown is rendered as "—" or as an explicit notice, never as a zero.
 */

import AppShell from "./components/AppShell";
import PublicLanding from "./components/PublicLanding";
import MobileCareerTools from "./components/MobileCareerTools";
import RecommendedJobs from "./dashboard/components/RecommendedJobs";
import CareerToolsCarousel from "./dashboard/components/CareerToolsCarousel";
import Link from "next/link";
import CareerHome from "./dashboard/components/CareerHome";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { homepageMetadata } from "@/lib/seo/metadata";
import { Suspense } from "react";
import SessionTracker from "./components/SessionTracker";
import JobAlertPrompt from "./components/JobAlertPrompt";
import { ProUpgradeCard } from "./components/ProUpgrade";
import {
  RECENT_ACTIVITY_LIMIT,
  buildRecentActivity,
} from "./dashboard/recentActivity";
import { computeWindowReport } from "./dashboard/report";
import {
  firstParamValue,
  resolveReportingWindow,
} from "./dashboard/reportingWindow";
import DashboardReportClient from "./dashboard/components/DashboardReportClient";
import ReportingWindowControl from "./dashboard/components/ReportingWindowControl";
import RecentActivity from "./dashboard/components/RecentActivity";
import QuickActions from "./dashboard/components/QuickActions";
import GmailScanModule from "./dashboard/components/GmailScanModule";
import { createClient } from "@/lib/supabase/server";
import {
  fetchApplications,
  fetchRecentStatusHistory,
} from "@/lib/api/applications";
import type {
  Application,
  ApplicationStatusHistory,
} from "./applications/types";

interface HomeProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  // Cookie names conservatively exclude the signed-in dashboard at the same URL.
  // No auth request, token parsing, cookie mutation or change to the page's guard.
  const cookieStore = await cookies();
  return homepageMetadata(cookieStore.getAll().map(cookie => cookie.name), await searchParams);
}

export default async function Home({ searchParams }: HomeProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // PUBLIC HOMEPAGE (required for Google OAuth brand verification).
  //
  // Signed-out visitors — including Google's verification reviewers — get a
  // public marketing landing that names the product, explains what it does, and
  // links to the legal pages, with NO authenticated data access. Signed-in users
  // fall through to the dashboard below. This is a server-side branch, so the
  // homepage's primary content never depends on client-side authentication.
  if (!user) {
    return <PublicLanding />;
  }

  // The window param is read here and narrowed below. It is never trusted raw.
  const params = await searchParams;
  const requestedWindow = firstParamValue(params.window);

  // Applications, status history, the Gmail connection and the scan facts are
  // independent reads, so run them concurrently rather than as a sequential
  // waterfall. Each is settled separately so one failure cannot blank the whole
  // dashboard. Every Gmail module is imported dynamically inside the read, so
  // none of that data-access code can be pulled toward the client bundle.
  const [
    applicationsResult,
    statusHistoryResult,
    gmailResult,
    reviewResult,
    unknownBucketResult,
    opportunityCountResult,
    latestJobResult,
    latestCompletedJobResult,
    openJobResult,
  ] = await Promise.allSettled([
    fetchApplications(supabase),
    // Recent activity is built from these rows and from nothing else.
    user
      ? fetchRecentStatusHistory(supabase, user.id, RECENT_ACTIVITY_LIMIT)
      : Promise.resolve<ApplicationStatusHistory[]>([]),
    user
      ? import("@/lib/api/gmail").then(({ getGmailConnection }) =>
          // Pass the known user id so this does not repeat getUser().
          getGmailConnection(supabase, user.id)
        )
      : Promise.resolve(null),
    user
      ? import("@/lib/api/gmailActivity").then(({ fetchUnlinkedActivity }) =>
          fetchUnlinkedActivity(supabase, user.id, 200)
        )
      : Promise.resolve([]),
    user
      ? import("@/lib/api/gmailActivity").then(({ countUnknownBucket }) =>
          // Counted in the database: the entry point needs N, not the rows.
          countUnknownBucket(supabase, user.id)
        )
      : Promise.resolve(0),
    user
      ? import("@/lib/api/gmailActivity").then(({ countJobOpportunities }) =>
          // Opportunities are counted, never listed as applications.
          countJobOpportunities(supabase, user.id)
        )
      : Promise.resolve(0),
    user
      ? import("@/lib/api/gmailActivity").then(({ getLatestSyncJob }) =>
          getLatestSyncJob(supabase, user.id)
        )
      : Promise.resolve(null),
    user
      ? import("@/lib/api/gmailActivity").then(
          ({ getLatestCompletedSyncJob }) =>
            // Read-only: its stored bounds are what the default reporting window
            // is recovered from.
            getLatestCompletedSyncJob(supabase, user.id)
        )
      : Promise.resolve(null),
    user
      ? import("@/lib/api/gmailActivity").then(({ getOpenSyncJob }) =>
          getOpenSyncJob(supabase, user.id)
        )
      : Promise.resolve(null),
  ]);

  let applications: Application[] = [];
  if (applicationsResult.status === "fulfilled") {
    applications = applicationsResult.value;
  } else {
    console.error("Error fetching applications:", applicationsResult.reason);
  }
  // Drives an explicit notice: an empty stat row would otherwise read as "you
  // have no applications", which is a different claim from "we could not load
  // them".
  const applicationsFailed = applicationsResult.status === "rejected";

  if (statusHistoryResult.status === "rejected") {
    console.error(
      "Error fetching recent status history:",
      statusHistoryResult.reason
    );
  }
  // A failed read reads as "nothing recorded", which the panel states as an
  // empty feed. It never falls back to deriving events from application rows.
  const statusHistory: ApplicationStatusHistory[] =
    statusHistoryResult.status === "fulfilled" ? statusHistoryResult.value : [];

  if (gmailResult.status === "rejected") {
    console.error("Error fetching Gmail connection:", gmailResult.reason);
  }
  const gmailConnection =
    gmailResult.status === "fulfilled" ? gmailResult.value : null;
  const gmailConnected = gmailConnection !== null;

  if (reviewResult.status === "rejected") {
    console.error("Error loading unlinked Gmail activity:", reviewResult.reason);
  }
  if (unknownBucketResult.status === "rejected") {
    console.error(
      "Error counting unknown-employer Gmail activity:",
      unknownBucketResult.reason
    );
  }
  if (latestJobResult.status === "rejected") {
    console.error("Error loading the latest Gmail scan:", latestJobResult.reason);
  }
  if (latestCompletedJobResult.status === "rejected") {
    console.error(
      "Error loading the latest completed Gmail scan:",
      latestCompletedJobResult.reason
    );
  }
  if (openJobResult.status === "rejected") {
    console.error("Error loading the open Gmail scan:", openJobResult.reason);
  }

  // A failed count reads as an empty surface, so the scan module renders without
  // that entry point rather than breaking. It is never presented as a fact about
  // your applications.
  const unknownBucketCount =
    unknownBucketResult.status === "fulfilled" ? unknownBucketResult.value : 0;
  // Job opportunities: counted, never an application. A failed read shows nothing
  // rather than a misleading zero being treated as fact.
  const opportunityCount =
    opportunityCountResult.status === "fulfilled"
      ? opportunityCountResult.value
      : 0;


  const latestJob =
    latestJobResult.status === "fulfilled" ? latestJobResult.value : null;
  const latestCompletedJob =
    latestCompletedJobResult.status === "fulfilled"
      ? latestCompletedJobResult.value
      : null;
  const openJob = openJobResult.status === "fulfilled" ? openJobResult.value : null;

  // The reported window: the URL param when it is one of 7d / 30d / 90d,
  // otherwise the window the last completed scan actually covered, otherwise the
  // 30-day default. A junk param resolves down the same chain rather than
  // erroring.
  const reportingWindow = resolveReportingWindow({
    param: requestedWindow,
    latestScan: latestCompletedJob
      ? {
          windowStart: latestCompletedJob.windowStart,
          windowEnd: latestCompletedJob.windowEnd,
        }
      : null,
  });

  // One clock for every derivation on this render, so the KPI row, the charts and
  // the activity list cannot disagree about where "now" is.
  const now = new Date();
  // Applications only. No scan counter is an input to this call.
  const report = computeWindowReport(applications, reportingWindow, now);

  // Real recorded events only, named against the applications in view.
  const recentActivity = buildRecentActivity(
    statusHistory,
    report.applications,
    RECENT_ACTIVITY_LIMIT
  );

  return (
    <AppShell>
      <>
        {/* Track authenticated session activity (non-blocking, once per day) */}
        <SessionTracker />
        <MobileCareerTools />
        <JobAlertPrompt />
        <div className="mb-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Suspense fallback={<section className="product-panel"><p className="product-kicker">Career Assistant</p><h1>Find your next opportunity.</h1><p className="mt-3 text-sm text-text-secondary">Loading your career workspace…</p></section>}><CareerHome userId={user.id} name={typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim().split(/\s+/)[0].slice(0, 30) : undefined} /></Suspense>
          <CareerToolsCarousel />
        </div>
        <ProUpgradeCard />
        <Suspense fallback={<section className="product-panel mb-6"><h2>Opportunities to explore</h2><p className="mt-3 text-sm text-text-muted">Checking available sources…</p></section>}><RecommendedJobs /></Suspense>
        <details className="mt-6 rounded-lg border border-border bg-surface p-4 sm:p-5">
          <summary className="cursor-pointer text-sm font-semibold text-text">Application overview · totals and activity</summary>
        
        {/* Header. Compact — this page's hierarchy is established below by
            size and position, not by an oversized title here. */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="mt-5 text-xl font-semibold tracking-tight text-text">
                Your application activity
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Here&apos;s what&apos;s happening with your job search.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Governs the KPIs and charts below; unrelated to the Gmail scan
                  window further down the page. */}
              <ReportingWindowControl selected={reportingWindow} />

              {/*
                Jumps to the EXISTING Gmail tracking section further down this
                page — it does not duplicate the scanner. A plain anchor, so it
                works with no client JavaScript and survives refresh and
                back/forward; `scroll-mt-*` on the target keeps the heading clear
                of the sticky top bar. Smooth scrolling comes from the global
                `scroll-behavior`, which the reduced-motion rule already disables
                for users who ask for that.

                The label is always "Track My Applications": the tracking section
                it targets handles both states — it starts the Gmail connect flow
                when there is no connection yet, and runs the scan once connected.
              */}
              <a
                href="#gmail-tracking"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text"
              >
                {/* Always the same primary action, connected or not. When Gmail
                    is not yet connected the tracking section it lands on starts
                    the OAuth connect flow directly; when it is connected that
                    section runs the scan. The label never changes to "Connect
                    Gmail", so the primary action reads consistently. */}
                Track My Application
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          {applicationsFailed && (
            <div className="mb-6 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
              Your applications could not be loaded just now. The numbers below
              are incomplete — reload to try again.
            </div>
          )}

          {/* PRIMARY: the application pipeline. This is the product. Every number
              here is a persisted `applications` row — no Gmail counter is a KPI
              input anywhere in this section. */}
          <section id="reporting" className="scroll-mt-6">
            <DashboardReportClient serverApplications={report.applications} window={reportingWindow} nowIso={now.toISOString()}>
                <RecentActivity activities={recentActivity} />
            </DashboardReportClient>
          </section>
        </details>

          {/* SECONDARY: the input source. Gmail feeds the pipeline above; it does
              not compete with it for attention. Deliberately smaller and lower on
              the page, with the language of a sync mechanism rather than a
              standalone feature. */}
          {/* The shortcut above targets this id. `scroll-mt-20` clears the sticky
              header so the section heading is not hidden under it on arrival. */}
          <div id="gmail-tracking" className="mt-6 scroll-mt-20">
            {process.env.JOBTRACKOS_AUTOMATIC_TRACKING_ENABLED === "true" ? <GmailScanModule
              connected={gmailConnected}
              lastSyncAt={gmailConnection?.lastSyncAt ?? null}
              resumable={openJob !== null}
              initialProgress={
                openJob
                  ? {
                      messagesSeen: openJob.messagesSeen,
                      candidates: openJob.candidates,
                    }
                  : null
              }
              latestScan={
                latestJob
                  ? {
                      finishedAt: latestJob.updatedAt,
                      status: latestJob.status,
                      messagesSeen: latestJob.messagesSeen,
                      candidates: latestJob.candidates,
                      applicationsCreated: latestJob.applicationsFound,
                      applicationsUpdated: latestJob.applicationsUpdated,
                    }
                  : null
              }
              // Unknown employer only. There is no approval queue in this flow.
              exceptions={{ unknownEmployer: unknownBucketCount }}
              opportunityCount={opportunityCount}
            /> : <section className="product-panel">
              <p className="product-kicker">Automatic tracking · Coming soon</p>
              <h2>Track My Application</h2>
              <p className="mt-2 text-sm text-text-secondary">Apply anywhere. Track every application in one place.</p>
              <Link href="/applications" className="product-button mt-4">Open manual application tracker</Link>
            </section>}
          </div>

        <div className="mt-4">
          <QuickActions />
          {process.env.JOBTRACKOS_AUTOMATIC_TRACKING_ENABLED === "true" && <a href="/gmail/review" className="mt-4 inline-flex text-sm font-medium text-accent">Review application updates →</a>}
        </div>
      </>
    </AppShell>
  );
}
