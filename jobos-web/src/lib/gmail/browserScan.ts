/**
 * Browser-only Gmail scanning POC.
 *
 * CLIENT ONLY â€” runs entirely in the browser with NO backend calls.
 *
 * This module fetches Gmail messages directly from the browser using a
 * browser-issued access token, classifies them using the existing deterministic
 * logic, and returns scan results WITHOUT persisting anything or transmitting
 * any Gmail data to JobTrackOS servers.
 *
 * CRITICAL SECURITY PROPERTIES:
 * - Access token stays in memory only (no localStorage/sessionStorage/cookies)
 * - Gmail message data never sent to /api routes or Supabase
 * - No AI API calls from browser
 * - Classification is purely deterministic
 */

import {
  listMessages,
  getMessageMetadata,
  getMessageFull,
  GmailApiError,
  type GmailMessageRef,
} from "./client.ts";
import { buildGmailQuery, type ScanWindow } from "./query.ts";
import { parseGmailMessage, type ParsedEmail } from "./parse.ts";
import { evaluateEmailWithEvidence, sanitizeCompanyName, portalNameFromDomain } from "./heuristics.ts";
import type { EmailCategory } from "./heuristics.ts";
import type { EvidenceReason } from "./applicationEvidence.ts";
import { resolveEmployer } from "./employer.ts";
import { inferStatusFromCategory } from "./statusInference.ts";
import type { ApplicationStatus } from "@/app/applications/types";
import { extractExplicitRole } from "./localApplications.ts";

/** Configuration for the browser scan. */
export interface BrowserScanConfig {
  /** Browser-issued Gmail access token. Never persisted. */
  accessToken: string;
  /** How far back to scan (7d, 30d, 60d, 90d). */
  window: ScanWindow;
  /** Progress callback for live updates. */
  onProgress?: (progress: BrowserScanProgress) => void;
}

/** Live progress during a scan. */
export interface BrowserScanProgress {
  /** Messages listed from Gmail so far. */
  messagesListed: number;
  /** Messages fetched and classified so far. */
  messagesProcessed: number;
  /** Messages classified as candidates so far. */
  candidates: number;
  /** Current status message. */
  status: string;
}

/** Classification result for one message. */
export interface ClassifiedMessage {
  gmailMessageId: string;
  gmailThreadId: string;
  subject: string;
  sender: string | null;
  senderDomain: string | null;
  emailDate: string | null;
  category: EmailCategory;
  confidence: number;
  evidenceReason: EvidenceReason;
  /** True when this is a strong lifecycle event. */
  isLifecycle: boolean;
  /** Inferred application status */
  status: ApplicationStatus;
  /** Company name (sanitized) */
  company: string | null;
  /** Job title/role */
  jobTitle: string | null;
  /** Job URL if detected */
  jobUrl: string | null;
  /** Job portal/platform name (LinkedIn, Naukri, etc.) or null for direct employer email */
  jobPortal: string | null;
}

/** Final scan results. */
export interface BrowserScanResult {
  /** Explicitly excluded messages, used to hide prior false detections without deleting them. */
  excludedMessageIds: string[];
  /** Unresolved job evidence, kept reviewable without inventing a status. */
  reviewMessages: GmailReviewMessage[];
  /** Requests that could not be read; these are not legitimate zero results. */
  messagesFailed: number;
  metadataFailed: number;
  truncated: boolean;
  /** Total messages listed from Gmail. */
  messagesListed: number;
  /** Total messages fetched and classified. */
  messagesProcessed: number;
  /** Messages classified as candidates. */
  candidates: number;
  /** Classified candidate messages. */
  candidateMessages: ClassifiedMessage[];
  /** Messages that were ambiguous after body escalation. */
  ambiguousCount: number;
  /** Messages re-fetched with body for escalation. */
  bodyEscalated: number;
  /** Of those, how many were resolved by body content. */
  bodyResolved: number;
  /** Evidence reason counts. */
  evidenceReasonCounts: Record<string, number>;
}

export interface GmailReviewMessage {
  gmailMessageId: string;
  emailDate: string | null;
  senderDomain: string | null;
  company: string | null;
  jobTitle: string | null;
  evidenceReason: EvidenceReason;
}

function reviewMessage(email: ParsedEmail, reason: EvidenceReason): GmailReviewMessage {
  return { gmailMessageId: email.gmailMessageId, emailDate: email.emailDate,
    senderDomain: email.senderRootDomain,
    company: sanitizeCompanyName(resolveEmployer(email, email.senderRootDomain), email.senderRootDomain),
    jobTitle: extractExplicitRole(email.subject, email.snippet, email.bodyText), evidenceReason: reason };
}

/** Hard limit for POC: stop listing if we reach this many messages. */
const POC_MESSAGE_LIMIT = 2000;

/** Maximum messages to fetch per batch (bounded concurrency). */
/** Maximum ambiguous messages to escalate with full body fetch. */
const BODY_ESCALATION_LIMIT = 40;

/** Bounded concurrency for metadata fetches. */
const METADATA_CONCURRENCY = 5;

/**
 * Run concurrent operations with bounded parallelism.
 */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  let stopped = false;

  async function worker(): Promise<void> {
    while (!stopped && cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        results[index] = await fn(items[index]);
      } catch (error) {
        stopped = true;
        throw error;
      }
    }
  }

  const workerCount = Math.min(limit, items.length);
  const workers = await Promise.allSettled(Array.from({ length: workerCount }, () => worker()));
  const failure = workers.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;

  return results.filter(() => true);
}

/** Baseline-sized batches avoid a continuous burst while completing the queue. */
async function mapInBatches<T, R>(items: T[], fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += 10) {
    results.push(...await mapWithConcurrency(items.slice(start, start + 10), METADATA_CONCURRENCY, fn));
    if (start + 10 < items.length) await new Promise(resolve => setTimeout(resolve, 100));
  }
  return results;
}

/**
 * Scan Gmail directly from the browser.
 *
 * This is the POC entry point. It:
 * 1. Builds the Gmail query for the selected window
 * 2. Paginates through Gmail messages
 * 3. Fetches metadata with bounded concurrency
 * 4. Classifies using deterministic logic
 * 5. Escalates ambiguous messages with body fetch
 * 6. Returns results WITHOUT persisting or transmitting to backend
 */
export async function scanGmailInBrowser(
  config: BrowserScanConfig
): Promise<BrowserScanResult> {
  const { accessToken, window: scanWindow, onProgress } = config;

  // Build the Gmail query for the selected window
  const query = buildGmailQuery({ range: scanWindow });

  const allMessageRefs: GmailMessageRef[] = [];
  const candidateMessages: ClassifiedMessage[] = [];
  const excludedMessageIds: string[] = [];
  const reviewMessages: GmailReviewMessage[] = [];
  const evidenceReasonCounts: Record<string, number> = {};
  let candidates = 0;
  let pageToken: string | null = null;
  let bodyEscalated = 0;
  let bodyResolved = 0;
  let messagesFailed = 0;
  let truncated = false;
  let lastFailure: unknown;
  const seenMessages = new Set<string>();
  const seenPages = new Set<string>();

  // Phase 1: List all messages matching the query
  onProgress?.({
    messagesListed: 0,
    messagesProcessed: 0,
    candidates: 0,
    status: "Listing messages from Gmail...",
  });

  while (true) {
    if (allMessageRefs.length >= POC_MESSAGE_LIMIT) {
      truncated = true;
      onProgress?.({
        messagesListed: allMessageRefs.length,
        messagesProcessed: 0,
        candidates: 0,
        status: `POC limit reached (${POC_MESSAGE_LIMIT} messages). Processing...`,
      });
      break;
    }

    const listResult = await listMessages(accessToken, {
      query,
      pageToken: pageToken ?? undefined,
      maxResults: 100,
    });

    for (const ref of listResult.messages) {
      if (!ref || typeof ref.id !== "string" || !ref.id || seenMessages.has(ref.id)) continue;
      if (allMessageRefs.length >= POC_MESSAGE_LIMIT) { truncated = true; break; }
      seenMessages.add(ref.id);
      allMessageRefs.push(ref);
    }

    onProgress?.({
      messagesListed: allMessageRefs.length,
      messagesProcessed: 0,
      candidates: 0,
      status: `Listed ${allMessageRefs.length} messages...`,
    });

    if (!listResult.nextPageToken) break;
    if (seenPages.has(listResult.nextPageToken)) {
      throw new Error("Gmail returned repeated pages. Please retry the scan.");
    }
    seenPages.add(listResult.nextPageToken);
    pageToken = listResult.nextPageToken;
  }

  if (allMessageRefs.length === 0) {
    return {
      messagesListed: 0,
      messagesFailed: 0,
      metadataFailed: 0,
      truncated: false,
      messagesProcessed: 0,
      candidates: 0,
      candidateMessages: [],
      excludedMessageIds: [],
      reviewMessages: [],
      ambiguousCount: 0,
      bodyEscalated: 0,
      bodyResolved: 0,
      evidenceReasonCounts: {},
    };
  }

  // Phase 2: Fetch metadata and classify in batches
  onProgress?.({
    messagesListed: allMessageRefs.length,
    messagesProcessed: 0,
    candidates: 0,
    status: "Fetching and classifying messages...",
  });

  const ambiguousEmails: Array<{ email: ParsedEmail; reason: EvidenceReason }> = [];
  let processed = 0;

  await mapInBatches(allMessageRefs, async (ref) => {
    try {
      const gmailMessage = await getMessageMetadata(accessToken, ref.id);
      if (gmailMessage?.id !== ref.id) throw new Error("Gmail returned an invalid message.");
      const email = parseGmailMessage(gmailMessage);

      const { evidence, verdict } = evaluateEmailWithEvidence(email);

      // Track evidence reasons
      evidenceReasonCounts[evidence.reason] =
        (evidenceReasonCounts[evidence.reason] ?? 0) + 1;

      if (!verdict.candidate) {
        if (evidence.reason.startsWith("excluded_")) excludedMessageIds.push(email.gmailMessageId);
        return;
      }

      candidates++;

      const confirmationInStatusNotice = (verdict.category === "APPLICATION_CONFIRMATION" || verdict.category === "APPLICATION_RECEIVED")
        && /\b(?:application|candidacy)\b[^\n]{0,70}\bstatus (?:update|change)\b/i.test(email.subject);
      if (verdict.needsAI || confirmationInStatusNotice) {
        // Ambiguous - will escalate with body later
        ambiguousEmails.push({ email, reason: evidence.reason });
        return;
      }

      // Deterministic classification succeeded
      const company = sanitizeCompanyName(
        resolveEmployer(email, email.senderRootDomain),
        email.senderRootDomain
      );
      
      const jobPortal = portalNameFromDomain(email.senderRootDomain);
      
      const inferredStatus = inferStatusFromCategory(verdict.category ?? "OTHER_JOB_RELATED");
      
      // Only include if we have a valid status
      if (inferredStatus) {
        candidateMessages.push({
          gmailMessageId: email.gmailMessageId,
          gmailThreadId: email.gmailThreadId,
          subject: email.subject,
          sender: email.sender,
          senderDomain: email.senderRootDomain,
          emailDate: email.emailDate,
          category: verdict.category ?? "OTHER_JOB_RELATED",
          confidence: verdict.confidence,
          evidenceReason: evidence.reason,
          isLifecycle: evidence.isLifecycleEvent,
          status: inferredStatus,
          company,
          jobTitle: extractExplicitRole(email.subject, email.snippet, email.bodyText),
          jobUrl: email.jobUrl,
          jobPortal,
        });
      } else {
        reviewMessages.push(reviewMessage(email, evidence.reason));
      }

    } catch (error) {
      messagesFailed++;
      lastFailure = error;
      if (error instanceof GmailApiError && error.kind === "unauthorized") throw error;
      if (error instanceof GmailApiError && (error.kind === "rate_limit" || error.kind === "unavailable")) {
        await new Promise(resolve => setTimeout(resolve, 1_000));
      }
    } finally {
      processed++;
      if (processed % 10 === 0 || processed === allMessageRefs.length) onProgress?.({
      messagesListed: allMessageRefs.length,
      messagesProcessed: processed,
      candidates,
      status: `Processed ${processed}/${allMessageRefs.length} messages, ${candidates} candidates found...`,
      });
    }
  });
  if (messagesFailed === processed) {
    throw lastFailure instanceof GmailApiError ? lastFailure
      : new Error("No Gmail messages could be read. Please retry the scan.");
  }
  const metadataFailed = messagesFailed;
  // The body budget must select Gmail list order, never network completion order.
  const messageOrder = new Map(allMessageRefs.map((ref, index) => [ref.id, index]));
  ambiguousEmails.sort((a, b) => messageOrder.get(a.email.gmailMessageId)! - messageOrder.get(b.email.gmailMessageId)!);

  // Phase 3: Escalate ambiguous messages with full body fetch
  if (ambiguousEmails.length > 0) {
    onProgress?.({
      messagesListed: allMessageRefs.length,
      messagesProcessed: processed,
      candidates,
      status: `Escalating ${Math.min(ambiguousEmails.length, BODY_ESCALATION_LIMIT)} ambiguous messages with body content...`,
    });

    const toEscalate = ambiguousEmails.slice(0, BODY_ESCALATION_LIMIT);
    const deferred = ambiguousEmails.slice(BODY_ESCALATION_LIMIT);


    const escalationResults = await mapInBatches(
      toEscalate,
      async ({ email, reason }) => {
        try {
          const fullMessage = await getMessageFull(accessToken, email.gmailMessageId);
          if (fullMessage?.id !== email.gmailMessageId) throw new Error("Gmail returned an invalid message.");
          const fullEmail = parseGmailMessage(fullMessage);

          const { evidence, verdict } = evaluateEmailWithEvidence(fullEmail);

          if (!verdict.candidate || verdict.needsAI) {
            // Still ambiguous after body fetch
            return { resolved: false, email: fullEmail, reason: evidence.reason };
          }

          // Body resolved it!
          const company = sanitizeCompanyName(
            resolveEmployer(fullEmail, fullEmail.senderRootDomain),
            fullEmail.senderRootDomain
          );
          
          const jobPortal = portalNameFromDomain(fullEmail.senderRootDomain);
          
          const inferredStatus = inferStatusFromCategory(verdict.category ?? "OTHER_JOB_RELATED");
          
          // Only return if we have a valid status
          if (!inferredStatus) {
            return { resolved: false, email, reason };
          }
          
          return {
            resolved: true,
            classified: {
              gmailMessageId: fullEmail.gmailMessageId,
              gmailThreadId: fullEmail.gmailThreadId,
              subject: fullEmail.subject,
              sender: fullEmail.sender,
              senderDomain: fullEmail.senderRootDomain,
              emailDate: fullEmail.emailDate,
              category: verdict.category ?? "OTHER_JOB_RELATED",
              confidence: verdict.confidence,
              evidenceReason: evidence.reason,
              isLifecycle: evidence.isLifecycleEvent,
              status: inferredStatus,
              company,
              jobTitle: extractExplicitRole(fullEmail.subject, fullEmail.snippet, fullEmail.bodyText),
              jobUrl: fullEmail.jobUrl,
              jobPortal,
            },
          };
        } catch (error) {
          messagesFailed++;
          if (error instanceof GmailApiError && error.kind === "unauthorized") throw error;
          if (error instanceof GmailApiError && (error.kind === "rate_limit" || error.kind === "unavailable")) {
            await new Promise(resolve => setTimeout(resolve, 1_000));
          }
          // Fetch failed, stays ambiguous
          return { resolved: false, email, reason };
        }
      }
    );
    bodyEscalated = escalationResults.length;

    for (const result of escalationResults) {
      if (result.resolved && "classified" in result && result.classified) {
        candidateMessages.push(result.classified);
        bodyResolved++;
      } else {
        if ("email" in result && result.email) reviewMessages.push(reviewMessage(result.email, result.reason));
      }
    }

    // Deferred messages stay ambiguous
    reviewMessages.push(...deferred.map(({email, reason}) => reviewMessage(email, reason)));
  }

  return {
    messagesListed: allMessageRefs.length,
    excludedMessageIds,
    messagesFailed,
    metadataFailed,
    truncated,
    messagesProcessed: processed,
    candidates,
    candidateMessages,
    reviewMessages,
    ambiguousCount: reviewMessages.length,
    bodyEscalated,
    bodyResolved,
    evidenceReasonCounts,
  };
}

