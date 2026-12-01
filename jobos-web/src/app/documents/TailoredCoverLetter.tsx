"use client";
import { useState } from "react";
import DocumentWorkbench, { type LetterSeed } from "./DocumentWorkbench";
import { fetchResume } from "@/lib/api/resumes";
import { createClient } from "@/lib/supabase/client";

export default function TailoredCoverLetter({ resumeId, role = "", company = "", jobDescription = "" }: {
  resumeId: string | null;
  role?: string;
  company?: string;
  jobDescription?: string;
}) {
  const [seed, setSeed] = useState<LetterSeed | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = Boolean(resumeId && role.trim() && jobDescription.trim());
  async function start() {
    if (!ready || !resumeId || busy) return;
    setBusy(true); setError(null);
    try {
      const text = (await fetchResume(createClient(), resumeId))?.extractedText ?? "";
      if (!text.trim()) throw new Error("This resume has no readable text. Select another resume or upload a readable PDF/DOCX, then retry.");
      setSeed({ resumeText: text, role, company, jobDescription });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Your resume could not load. Please retry."); }
    finally { setBusy(false); }
  }
  return <section className="tailored-cover-letter">
    <div className="studio-format-heading">
      <div>
        <p className="product-kicker">YOUR APPLICATION LETTER</p>
        <h3>Tailored Cover Letter</h3>
        <p className="document-help">Draft a letter from your selected resume and this job description.</p>
      </div>
      {!seed && <button type="button" className="product-button product-button-primary" disabled={!ready || busy} onClick={() => void start()}>{busy ? "Preparing your letter…" : "Tailor Cover Letter"}</button>}
    </div>
    {!ready && <p className="document-help">Select a readable resume and a job with a description.</p>}
    {error && <p role="alert" className="product-notice product-error">{error}</p>}
    {seed && <DocumentWorkbench kind="letter" embedded seed={seed} />}
  </section>;
}
