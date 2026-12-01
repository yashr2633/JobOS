"use client";

import { useCallback, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  DEFAULT_SCAN_WINDOW,
  isScanWindow,
  type ScanWindow,
} from "@/lib/gmail/query";
import {
  SCAN_WINDOW_OPTIONS,
  scanWindowDays,
} from "@/lib/gmail/scanWindowOptions";
import {
  describeScanCounts,
  describeScanOutcome,
  explainNoImports,
  runScanBatches,
  type ScanProgress,
  type ScanRunTotals,
} from "../scanRunner";
import {
  requestGmailBrowserAccessToken,
  resolveGoogleSubForAccessToken,
} from "@/lib/gmail/browserOAuth";
import {
  scanGmailInBrowser,
  type BrowserScanResult,
} from "@/lib/gmail/browserScan";
import {
  storeGmailApplications,
  isIndexedDBAvailable,
  setGmailIntegrationState,
  getGmailIntegrationState,
  type StoreGmailApplicationInput,
} from "@/lib/gmail/browserStore";
import { createClient } from "@/lib/supabase/client";
import { useGmailToken } from "@/lib/gmail/GmailTokenProvider";
import { GmailApiError } from "@/lib/gmail/client";
import { mergeReviewMessages, mergeExcludedMessageIds } from "@/lib/gmail/reviewMessages";

/** Persisted facts about the most recent scan job. Null fields stay unreported. */
export interface LatestScanView {
  /** `updated_at` of that job — the last moment it reported anything. */
  finishedAt: string | null;
  status: string | null;
  messagesSeen: number | null;
  /** Messages that job judged job-related. */
  candidates: number | null;
  applicationsCreated: number | null;
  applicationsUpdated: number | null;
}

/** Counts of the two exception surfaces that still live at /track-my-jobs. */
export interface ScanExceptionCounts {
  /**
   * Unknown_Bucket rows: real application evidence with no readable employer.
   *
   * The ONLY exception the primary flow surfaces. There is deliberately no
   * "needs approval" count here — see the note at `hasExceptions` below.
   */
  unknownEmployer: number;
}

interface GmailScanModuleProps {
  /** Resolved on the server, so no connection metadata reaches the browser. */
  connected: boolean;
  /** Last completed sync on the connection. */
  lastSyncAt: string | null;
  /** True when an interrupted job can be continued. */
  resumable: boolean;
  /** Progress already persisted for that open job. */
  initialProgress: ScanProgress | null;
  latestScan: LatestScanView | null;
  exceptions: ScanExceptionCounts;
  /**
   * Job opportunities in the ledger — alerts/recommendations, never
   * applications. Shown as a separate figure so it can never be read as an
   * application total.
   */
  opportunityCount: number;
}

function formatCount(value: number | null): string {
  return value === null ? "—" : value.toLocaleString();
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? "—" : new Date(parsed).toLocaleString();
}

/**
 * The Gmail scan module — the dashboard's one tracking control.
 *
 * Contains exactly the scan loop's surface: connection state, Connect Gmail,
 * window selection, Scan, live progress, the latest scan timestamp, an honest
 * completion summary, and a way back to the report. There is no manual
 * application selection and no review queue in the normal flow: the importer
 * organizes what it recognizes during the scan.
 *
 * The genuine exceptions it refuses to guess at — held proposals, unknown
 * employers, and the repair passes — still exist, at `/track-my-jobs`. That route
 * is no longer in the navigation; it is linked from here, and ONLY while its
 * counts are above zero, so an exception surface appears when there is an
 * exception and stays out of the way otherwise.
 *
 * Every number below is a figure the server reported or persisted. MESSAGE counts
 * and APPLICATION counts are rendered in separate labelled groups, and neither is
 * an input to any KPI: the dashboard's application figures are computed from the
 * `applications` table over the reporting window, independently of anything a
 * scan read.
 */
export default function GmailScanModule({
  lastSyncAt,
  resumable,
  initialProgress,
  latestScan,
  exceptions,
  opportunityCount,
}: GmailScanModuleProps) {
  const router = useRouter();
  const { accessToken, setAccessToken, clearToken } = useGmailToken();
  const running = useRef(false);
  const runNumber = useRef(0);

  const [scanning, setScanning] = useState(false);
  /** How much mailbox the next scan reads. 30 days is the recommendation. */
  const [selectedWindow, setSelectedWindow] =
    useState<ScanWindow>(DEFAULT_SCAN_WINDOW);
  /** The window the SERVER reported for this session's scan. */
  const [scannedWindow, setScannedWindow] = useState<ScanWindow | null>(null);
  const [progress, setProgress] = useState<ScanProgress | null>(initialProgress);
  const [message, setMessage] = useState<string | null>(null);
  const [messageDetail, setMessageDetail] = useState<string | null>(null);
  /** The counts line for the run, e.g. "243 Gmail messages processed · …". */
  const [countsLine, setCountsLine] = useState<string | null>(null);
  /**
   * Why a scan that found application-related mail persisted nothing.
   *
   * Shown instead of letting a clean-looking "scan complete" hide the boundary
   * where the work actually stopped.
   */
  const [importNote, setImportNote] = useState<string | null>(null);
  /**
   * Set when the scan succeeded but recording it for analytics did not.
   *
   * Deliberately separate from `error`: the scan result is already saved and is
   * not rolled back, so this must not read as a failed scan — but it must also
   * never be silently swallowed.
   */
  const [analyticsWarning, setAnalyticsWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);
  const [scanFinished, setScanFinished] = useState(false);
  /** What this session's scan reported. Null fields stay unreported. */
  const [liveTotals, setLiveTotals] = useState<ScanRunTotals | null>(null);
  /** True while the not-connected CTA is starting the OAuth connect flow. */
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  /**
   * POC: Start browser-only Gmail OAuth connect flow.
   *
   * Uses Google Identity Services to get an access token directly in the
   * browser. NO server OAuth flow involved. Token stays in memory only.
   */
  const startConnect = useCallback(async () => {
    setConnecting(true);
    setConnectError(null);

    try {
      const { accessToken: newToken, expiresIn } = await requestGmailBrowserAccessToken();
      
      // Store token in shared context (memory only)
      setAccessToken(newToken, expiresIn);
      setConnectError(null);
      setMessage("Gmail connected! Ready to scan.");
    } catch (err: unknown) {
      setConnectError(
        err instanceof Error ? err.message : "Could not connect Gmail."
      );
    } finally {
      setConnecting(false);
    }
  }, [setAccessToken]);

  /**
   * POC: Run browser-only Gmail scan with IndexedDB persistence.
   *
   * Uses the browser access token to fetch and classify Gmail messages
   * directly in the browser. NO /api/gmail/sync calls. NO Supabase. NO AI.
   * 
   * Results are persisted to IndexedDB partitioned by user.
   */
  const runScan = useCallback(async () => {
    if (running.current) return;

    if (!isIndexedDBAvailable()) {
      setError("IndexedDB is not available in this browser. Cannot persist scan results.");
      return;
    }

    running.current = true;
    const thisRun = ++runNumber.current;
    setScanning(true);
    setError(null);
    setMessage(null);
    setMessageDetail(null);
    setCountsLine(null);
    setImportNote(null);
    setAnalyticsWarning(null);
    setNeedsReconnect(false);
    setScanFinished(false);
    setProgress(null);

    const runWindow = selectedWindow;

    try {
      let currentToken = accessToken;

      // If no token in context, request one
      if (!currentToken) {
        const auth = await requestGmailBrowserAccessToken();
        currentToken = auth.accessToken;
        setAccessToken(currentToken, auth.expiresIn);
      }

      // Get the current user from Supabase (client-side only for partitioning)
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("Not authenticated. Please sign in.");
      }

      const result = await scanGmailInBrowser({
        accessToken: currentToken,
        window: runWindow,
        onProgress: (progress) => {
          setProgress({
            messagesSeen: progress.messagesProcessed,
            candidates: progress.candidates,
          });
          setMessage(progress.status);
        },
      });

      // Persist ALL candidate applications to IndexedDB
      // Do NOT filter out applications just because company is unknown
      // Unknown company applications should be preserved for user review
      const applicationsToStore = result.candidateMessages.filter(
        (msg) => msg.emailDate // Only require a valid date, not company
      );

      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser?.id !== user.id) throw new Error("Your session changed. Sign in and scan again.");

      // Persist to IndexedDB
      let storeResult = { added: 0, updated: 0, skipped: 0 };
      
      if (applicationsToStore.length > 0) {
        const storeInputs: StoreGmailApplicationInput[] = applicationsToStore.map(
          (msg) => ({
            userId: user.id,
            gmailMessageId: msg.gmailMessageId,
            gmailThreadId: msg.gmailThreadId,
            company: msg.company,
            role: msg.jobTitle,
            jobUrl: msg.jobUrl,
            appliedDate: msg.emailDate!,
            status: msg.status,
            category: msg.category,
            confidence: msg.confidence,
            evidenceReason: msg.evidenceReason,
            isLifecycle: msg.isLifecycle,
            jobPortal: msg.jobPortal,
          })
        );

        storeResult = await storeGmailApplications(storeInputs);
      }

      // Update integration state
      try {
        const previousState = await getGmailIntegrationState(user.id);
        await setGmailIntegrationState({
        userId: user.id,
        initialized: true,
        reviewMessages: mergeReviewMessages(previousState?.reviewMessages ?? [], result.reviewMessages, [...applicationsToStore.map(message => message.gmailMessageId), ...result.excludedMessageIds]),
        excludedMessageIds: mergeExcludedMessageIds(previousState?.excludedMessageIds ?? [], result.excludedMessageIds, applicationsToStore.map(message => message.gmailMessageId)),
        lastSuccessfulScanAt: result.messagesFailed || result.truncated ? previousState?.lastSuccessfulScanAt ?? null : new Date().toISOString(),
        lastScanWindow: runWindow,
      });
        window.dispatchEvent(new Event("jobos:gmail-applications-changed"));
      } catch {
        setAnalyticsWarning("Applications were saved, but scan history could not be saved. Please retry if needed.");
      }

      // Record this scan for server-side analytics.
      //
      // Runs for EVERY completed scan, including one that stored zero
      // applications — "was this Gmail account scanned" is independent of what
      // the scan found.
      //
      // Identity comes from the token this scan actually used, NOT from
      // gmail_connections: the browser-only flow never writes that table, so
      // reading it skipped recording entirely, and any legacy row there could
      // name a different Gmail account than the one just scanned.
      //
      // Kept in its own try/catch: the scan and its IndexedDB results are
      // already committed and must survive a recording failure. But the failure
      // is surfaced, never presented as success.
      void (async () => { try {
        if (result.messagesFailed || result.messagesProcessed < result.messagesListed || result.truncated) return;
        const googleSub = await resolveGoogleSubForAccessToken(currentToken);

        const windowEnd = new Date();
        const windowStart = new Date(windowEnd);
        windowStart.setDate(windowStart.getDate() - scanWindowDays(runWindow));

        const response = await fetch("/api/gmail/sync/record", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8_000),
          body: JSON.stringify({
            googleSub,
            expectedUserId: user.id,
            windowStart: windowStart.toISOString(),
            windowEnd: windowEnd.toISOString(),
            applicationsFound: storeResult.added + storeResult.updated,
            messagesProcessed: result.messagesProcessed,
            candidates: result.candidates,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Gmail analytics recording failed: ${response.status}`
          );
        }
      } catch {
        // Status/message only — no token, no email content.
        if (runNumber.current === thisRun) setAnalyticsWarning(
          "Your scan and applications were saved, but this scan could not be recorded for usage analytics."
        );
      } })();

      setScanFinished(true);
      setScannedWindow(runWindow);
      setLiveTotals({ created: storeResult.added, updated: storeResult.updated, listed: result.messagesListed,
        candidates: result.candidates, deduplicated: storeResult.skipped, fresh: null });

      // Format results
      const countsText = [
        `${result.messagesProcessed - result.metadataFailed} Gmail messages read`,
        result.messagesFailed > 0 ? `${result.messagesFailed} requests failed; retry to complete` : null,
        result.messagesListed > result.messagesProcessed ? `${result.messagesListed - result.messagesProcessed} messages not read; retry to complete` : null,
        `${result.candidates} application-related`,
        result.bodyEscalated > 0
          ? `${result.bodyEscalated} re-fetched with body content`
          : null,
        result.bodyResolved > 0
          ? `${result.bodyResolved} resolved by body analysis`
          : null,
        result.ambiguousCount > 0
          ? `${result.ambiguousCount} remain ambiguous`
          : null,
      ]
        .filter(Boolean)
        .join(" · ");

      setCountsLine(countsText);
      
      const persistedTotal = storeResult.added + storeResult.updated;
      setMessage(
        `${result.messagesFailed > 0 || result.truncated ? "Partial scan saved." : "Scan complete!"} ${persistedTotal} application${persistedTotal === 1 ? "" : "s"} updated.`
      );
      setMessageDetail(
        `${storeResult.added} new, ${storeResult.updated} updated, ${storeResult.skipped} unchanged.`
      );

      // Note about ambiguous messages
      if (result.ambiguousCount > 0) {
        setImportNote(
          `${result.ambiguousCount} ambiguous message${result.ambiguousCount === 1 ? "" : "s"} saved for review at /track-my-jobs; their application status is unknown.`
        );
      }
      if (result.truncated) setImportNote("The scan reached its 2,000-message limit. Use a shorter date window to finish scanning.");

      // Refresh the page to show updated counts
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "The scan failed.");
      
      // Check if it's an auth error
      if (err instanceof GmailApiError && err.kind === "unauthorized") {
        clearToken();
        setNeedsReconnect(true);
      }
    } finally {
      running.current = false;
      setScanning(false);
    }
  }, [accessToken, setAccessToken, clearToken, selectedWindow, router]);

  /**
   * Only genuine exceptions surface here, and the old review queue is not one.
   *
   * That queue was a manual APPROVAL step: job-related mail waiting for the user
   * to pick "Add as new / Merge / Ignore" before it could reach the dashboard.
   * The product has no such step — the importer organizes what it recognizes — so
   * linking to it from the primary flow told users their scan was incomplete
   * until they worked through a list. The route and its tooling still exist; it is
   * simply no longer presented as part of the normal workflow, and its count is
   * no longer even passed to this component.
   *
   * Unknown employer IS a genuine exception: real application evidence where no
   * employer could be determined. JobTrackOS refuses to invent one, so those are worth
   * showing — as information, not as a gate.
   */
  const hasExceptions = exceptions.unknownEmployer > 0;

  // This session's figures win where they exist; otherwise the persisted ones
  // from the last scan are shown. Both stay null when neither exists.
  const messagesProcessed = liveTotals?.listed ?? latestScan?.messagesSeen ?? null;
  const applicationRelated =
    liveTotals?.candidates ?? latestScan?.candidates ?? null;
  const created = liveTotals?.created ?? latestScan?.applicationsCreated ?? null;
  const updated = liveTotals?.updated ?? latestScan?.applicationsUpdated ?? null;

  return (
    <section className="rounded-md border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-text">
            Track My Application
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            Keep your application tracking up to date.
            {scannedWindow !== null &&
              ` · last ${scanWindowDays(scannedWindow)} days scanned`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <select
          id="scan-window"
          value={selectedWindow}
          disabled={scanning}
          onChange={(event) => {
            const next = event.target.value;
            if (isScanWindow(next)) setSelectedWindow(next);
          }}
          aria-label="How far back to sync"
          className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-text disabled:cursor-not-allowed disabled:opacity-50"
        >
          {SCAN_WINDOW_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => void runScan()}
          disabled={scanning}
          className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {scanning ? "Scanning..." : "Track my applications"}
        </button>

        {/* Compact, always-visible counts — the detail an interested user can
            check without a separate report. Never styled larger than the
            controls beside them. */}
        {(messagesProcessed !== null || created !== null || updated !== null) && (
          <span className="ml-auto text-xs text-text-muted">
            {formatCount(applicationRelated)} application-related ·{" "}
            {formatCount(created)} created · {formatCount(updated)} updated
            {opportunityCount > 0 && ` · ${formatCount(opportunityCount)} opportunities found`}
          </span>
        )}
      </div>

      {scanning && (
        <div className="mt-3 flex items-start gap-2.5">
          <div className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-border-strong border-t-accent" />
          <div>
            <p className="text-sm font-medium text-text">
              Scanning your Gmail for applications…
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              Keep this page open while the scan runs.
            </p>
            <p className="mt-1 text-xs text-text-muted">
              Read {progress?.messagesSeen ?? 0} emails,{" "}
              {progress?.candidates ?? 0} look job-related.
            </p>
          </div>
        </div>
      )}

      {message && (
        <div className="mt-3 rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-text-secondary">
          <p>{message}</p>
          {messageDetail && (
            <p className="mt-1 text-xs text-text-muted">{messageDetail}</p>
          )}
          {countsLine && (
            <p className="mt-1 text-xs text-text-muted">{countsLine}</p>
          )}
          {importNote && (
            <p className="mt-2 rounded-sm border border-warning/20 bg-warning-bg px-2 py-1.5 text-xs text-warning">
              {importNote}
            </p>
          )}
          {analyticsWarning && (
            <p className="mt-2 rounded-sm border border-warning/20 bg-warning-bg px-2 py-1.5 text-xs text-warning">
              {analyticsWarning}
            </p>
          )}
          {scanFinished && (
            <a
              href="#reporting"
              className="mt-2.5 inline-flex rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              View dashboard
            </a>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-md border border-danger/20 bg-danger-bg px-3 py-2 text-sm text-danger">
          {error}
          {needsReconnect && (
            <>
              {" "}
              <button
                type="button"
                onClick={() => void startConnect()}
                className="underline"
              >
                Reconnect Gmail
              </button>
            </>
          )}
        </p>
      )}

      {/* The exception surface still lives at /track-my-jobs. Linked only while
          there is genuinely something waiting — never a required approval step. 
          NOTE: POC mode doesn't interact with this. */}
      {hasExceptions && (
        <div className="mt-3 border-t border-border pt-3">
          <Link
            href="/track-my-jobs#unknown"
            className="text-xs font-medium text-warning underline-offset-2 hover:underline opacity-50"
          >
            {exceptions.unknownEmployer} application{exceptions.unknownEmployer === 1 ? "" : "s"} need a company name
          </Link>
        </div>
      )}
    </section>
  );
}
