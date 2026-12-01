import type { Metadata } from "next";
import Link from "next/link";
import { publicPageMetadata } from "@/lib/seo/metadata";

/**
 * Public Privacy Policy.
 *
 * Deliberately NOT wrapped in AppShell: it must render for anonymous visitors
 * (Google's OAuth verification reviewers included), so it composes its own
 * minimal public shell and pulls in no authenticated navigation. The route is
 * public by default — it is not listed in the middleware's protected prefixes.
 *
 * Every claim here is limited to what the project actually does: read-only
 * Gmail access for job tracking, storage in the app's managed backend, and the
 * ability to disconnect. It intentionally avoids asserting certifications,
 * encryption specifics, or retention periods that are not verified in the code.
 */
export const metadata: Metadata = publicPageMetadata("/privacy-policy", "Privacy Policy", "How JobTrackOS handles your account information and optional Gmail data.");

const LAST_UPDATED = "November 20, 2026";

/** Official monitored support address (matches Google OAuth Branding). */
const SUPPORT_EMAIL = "kenilja946@gmail.com";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-full bg-bg px-4 py-12 text-text sm:px-6">
      <article className="mx-auto w-full max-w-3xl">
        <header className="mb-8">
          <Link
            href="/"
            className="text-sm font-medium text-accent hover:text-accent-hover"
          >
            ← Back to JobTrackOS
          </Link>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Know where your career stands.
          </p>
          <p className="mt-2 text-sm text-text-muted">
            Last updated: {LAST_UPDATED}
          </p>
        </header>

        <div className="space-y-8 text-sm leading-6 text-text-secondary">
          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">First-party product analytics</h2>
            <p>We record limited product events, such as page views, job application-link clicks, document exports and checkout activity, to understand usage and diagnose failures. Browser-tab storage holds a random session identifier and campaign source for up to 30 minutes of inactivity; these are not advertising cookies or cross-site identifiers. Signed-in events may be linked to your account. Browser Do Not Track and Global Privacy Control signals disable optional client event collection.</p>
            <p className="mt-2">Our private admin report uses aggregate activity and account records. Analytics does not collect resume contents, Gmail message bodies, outreach message text, recruiter email addresses, or payment credentials. Raw IP addresses and user agents are not stored in product analytics. Account deletion removes associated account-linked product events. Essential account, security, consent and financial records are handled separately.</p>
          </section>
          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Meta marketing cookies</h2>
            <p>With your permission, we load the Meta Pixel to measure permitted page visits, public job views and successful registrations for advertising measurement. Meta receives browser and network information, including the page URL and IP address, and may use advertising cookies. We send public job identifiers, without adding your account email, resume content, messages or payment information. Public job-search filters and Meta test parameters are permitted; private workspaces and URLs containing account identifiers, credentials or contact details are excluded from Pixel events. Rejecting marketing cookies prevents the Pixel from loading. You can withdraw permission through Cookie preferences. Do Not Track and Global Privacy Control also disable this tracking.</p>
          </section>
          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Optional job emails</h2>
            <p>When you enable email job updates, JobTrackOS stores your selected role or company, location, frequency, and consent record. We use your verified account email to send matching job recommendations through Brevo when delivery is configured. Brevo receives your email address and the message content. Your resume and Gmail contents are not included.</p>
            <p className="mt-2">You can change your preferences in Settings → Job alerts or stop these emails using the unsubscribe link in a message. We store delivery records to avoid repeated jobs and diagnose sending problems. Account deletion also deletes the associated alert preferences, consent events and delivery records. WhatsApp job alerts are not currently offered.</p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Overview</h2>
            <p>
              JobTrackOS helps you track job applications, organize job-related
              email activity, and tailor resumes. This policy explains what
              information JobTrackOS collects, how it is used, and the choices
              you have. By using JobTrackOS you agree to this policy.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Optional public job search</h2>
            <p>
              When you choose Search the web in Find Jobs, your search keywords
              and location are sent to Google Gemini with Google Search to find
              public hiring pages. Your resume, profile, Gmail data and application
              history are not included in this request. Results are shown for that
              search and are not saved to our jobs database. Google processes
              these search requests under its applicable service terms.
            </p>
            <p className="mt-2">
              Find Jobs also loads public employer listings and India-eligible
              remote jobs from Himalayas. Submitted role, skill or company search
              keywords may be sent to Himalayas to find relevant listings. Your
              resume, profile and account details are not sent to that source.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Information we collect
            </h2>
            <p>
              JobTrackOS collects account information such as your email address
              and authentication details managed through our authentication
              provider. It also stores job-application data you create manually,
              and optionally, application-tracking records derived from Gmail if
              you choose to connect Gmail.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Google / Gmail connection is optional
            </h2>
            <p>
              Connecting Gmail is entirely optional. JobTrackOS works without it,
              and you can use the product to track applications you add
              yourself. You are only asked to connect Gmail if you choose to have
              JobTrackOS help find and organize job-related email.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              How we use Gmail data
            </h2>
            <p>
              When you connect Gmail, JobTrackOS requests{" "}
              <span className="font-medium text-text">read-only</span> access and
              uses it solely for user-initiated job-application tracking.
              Specifically:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                Gmail messages are analyzed in your browser to identify
                application confirmations, interview requests, assessments,
                offers, rejections, and related job-application lifecycle events.
              </li>
              <li>
                Derived application-tracking records may include employer name,
                role, application date, status, source (job portal or direct
                employer email), and Gmail message identifiers needed for
                deduplication.
              </li>
              <li>
                Raw Gmail message bodies are not persistently stored by
                JobTrackOS.
              </li>
              <li>
                JobTrackOS does not send, delete, modify, move, label, or
                otherwise manage your Gmail messages.
              </li>
              <li>Gmail data is never sold or used for advertising.</li>
              <li>
                JobTrackOS&apos;s use of information received from Google APIs
                adheres to the{" "}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  className="text-accent hover:text-accent-hover"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google API Services User Data Policy
                </a>
                , including the Limited Use requirements.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Browser-based Gmail processing
            </h2>
            <p>
              Gmail sync occurs through your browser. OAuth access tokens are
              temporary and kept in application memory while you use the Gmail
              tracking feature. Access tokens are not intentionally persisted in
              localStorage, sessionStorage, IndexedDB, or the JobTrackOS backend.
            </p>
            <p className="mt-3">
              Derived application-tracking records (employer, role, status, date,
              source, and Gmail identifiers) may be stored locally in your
              browser&apos;s IndexedDB to support offline access and fast
              retrieval. Raw Gmail message bodies are not persistently stored.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Reset, disconnect, and revoke
            </h2>
            <p>
              You have separate options to manage your Gmail integration:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <span className="font-medium text-text">Reset Scan Data:</span>{" "}
                Clears locally stored Gmail-derived tracking data and scan state
                for a fresh rescan. Does not remove your manual application
                records or disconnect Gmail authorization.
              </li>
              <li>
                <span className="font-medium text-text">Disconnect Gmail:</span>{" "}
                Clears JobTrackOS Gmail integration state. To fully revoke
                authorization, also visit your Google Account.
              </li>
              <li>
                <span className="font-medium text-text">
                  Revoke via Google Account:
                </span>{" "}
                You can review and revoke JobTrackOS&apos;s access directly from
                your Google Account security settings at{" "}
                <a
                  href="https://myaccount.google.com/permissions"
                  className="text-accent hover:text-accent-hover"
                  target="_blank"
                  rel="noreferrer"
                >
                  myaccount.google.com/permissions
                </a>
                .
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Data storage and security
            </h2>
            <p>
              JobTrackOS implements technical and access-control measures to
              protect your data:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <span className="font-medium text-text">
                  Account-level authorization:
                </span>{" "}
                Your application records, resumes, and other personal information
                are protected by Row Level Security (RLS) policies that restrict
                database access to your authenticated account. Users cannot
                access data belonging to other users.
              </li>
              <li>
                Resume Builder and Cover Letter drafts are saved in private
                storage scoped to your account. The Cover Letter draft tool
                prioritizes facts you enter or import; it does not send those
                facts to an AI provider. Adding a built resume to Resume Match
                creates a separate copy in your existing resume library.
              </li>
              <li>
                <span className="font-medium text-text">
                  Encrypted transmission:
                </span>{" "}
                All data transmitted between your browser and JobTrackOS is
                encrypted using HTTPS/TLS.
              </li>
              <li>
                <span className="font-medium text-text">
                  Local Gmail tracking data:
                </span>{" "}
                Gmail-derived application records stored locally in your browser
                are protected by browser security mechanisms and are isolated per
                user account.
              </li>
            </ul>
            <p className="mt-3">
              While we implement these protections, no method of electronic
              storage or transmission is completely secure. We cannot guarantee
              absolute security, but we limit data access to what the service
              requires to function and apply safeguards appropriate to the
              sensitivity of the information.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Data sharing
            </h2>
            <p>
              JobTrackOS does not sell your personal information. Data is
              processed by infrastructure providers (hosting, database, and
              authentication) only to the extent needed to deliver the service. If
              you use features that analyze text you submit (such as resume
              tailoring), that content may be processed by an AI service provider
              for that specific purpose.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Your choices</h2>
            <p>
              You can add or remove application data, disconnect Gmail, and stop
              using the service at any time. If you would like help with your
              data, contact us using the details below.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">
              Changes to this policy
            </h2>
            <p>
              We may update this policy from time to time. Material changes will
              be reflected by updating the &quot;Last updated&quot; date above.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Contact</h2>
            {/* TODO: Replace SUPPORT_EMAIL with the official, monitored support
                mailbox you control before submitting for Google verification. */}
            <p>
              Questions about this policy? Contact us at{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-accent hover:text-accent-hover"
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-text">Subscription payments and receipts</h2>
            <p>Paid checkout is processed by Razorpay. Your account email may be prefilled in checkout. Payment details you enter there are processed by the payment provider; JobTrackOS does not store your card details or UPI authentication credentials.</p>
            <p className="mt-3">We store subscription and payment references, amounts, payment status, refund records and access expiry dates to manage your plan. We use Brevo to send payment confirmation emails containing your receipt details. Resume content and Gmail message data are not sent to the payment provider for billing.</p>
          </section>

          <section className="border-t border-border pt-6">
            <p className="text-sm text-text-muted">
              See also our{" "}
              <Link
                href="/terms"
                className="text-accent hover:text-accent-hover"
              >
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
