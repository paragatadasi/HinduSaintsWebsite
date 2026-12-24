"use client";

import Link from "next/link";
import type { Route } from "next";
import { useRef, useState, type FormEvent } from "react";
import { ReviewSection, ReviewWorkflow } from "@/components/admin/review-ui";
import { carouselImportLimit, comparableJson } from "@/lib/carousel-import-client";

type Source = {
  sourceFingerprint: string;
  source: { mediaAssets: { id: string; sortOrder: number; cachedUrl: string }[] };
};
export function CarouselImportForm({ instagramItemId, saintId, canSubmit }: {
  instagramItemId: string; saintId: string; canSubmit: boolean;
}) {
  const [source, setSource] = useState<Source | null>(null);
  const [sourceJson, setSourceJson] = useState("");
  const [payload, setPayload] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState("");
  const [verified, setVerified] = useState(false);
  const retry = useRef<{ signature: string; id: string } | null>(null);
  const api = "/api/admin/carousel-extractions";

  async function loadSource() {
    setBusy(true); setError("");
    try {
      const response = await fetch(api + "?" + new URLSearchParams({ instagramItemId, saintId }), { cache: "no-store" });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error || "Source could not be loaded.");
      setSource(value); setSourceJson(JSON.stringify(value, null, 2));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Source could not be loaded. Try again.");
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setSavedId(""); setVerified(false);
    try {
      if (!source) throw new Error("Load the source before importing.");
      const parsed: unknown = JSON.parse(payload);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Provide an extraction JSON object.");
      const input = {
        instagramItemId, saintId, sourceFingerprint: source.sourceFingerprint,
        ...parsed,
        clientRequestId: undefined
      };
      if (input.instagramItemId !== instagramItemId || input.saintId !== saintId) {
        throw new Error("The JSON belongs to a different carousel or saint. Select that source first.");
      }
      const signature = comparableJson(input);
      if (retry.current?.signature !== signature) retry.current = { signature, id: crypto.randomUUID() };
      const body = JSON.stringify({ ...input, clientRequestId: retry.current.id });
      if (new TextEncoder().encode(body).byteLength > carouselImportLimit) throw new Error("Keep the full JSON request within 2 MiB. Image files stay in media storage.");
      const response = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Import could not be saved. Try again.");
      const id = result.extraction?.id;
      if (typeof id !== "string") throw new Error("The server did not return a saved extraction ID. Retry this submission.");
      setSavedId(id);
      const readback = await fetch(api + "/" + encodeURIComponent(id), { cache: "no-store" });
      if (!readback.ok) throw new Error("The extraction was saved. Open the saved record to verify it, or retry this submission.");
      const stored = await readback.json();
      if (stored.instagramItemId !== instagramItemId || stored.saintId !== saintId || stored.sourceFingerprint !== input.sourceFingerprint ||
        comparableJson(stored.rawOutput) !== comparableJson((parsed as { rawOutput?: unknown }).rawOutput) ||
        comparableJson(stored.document) !== comparableJson((parsed as { document?: unknown }).document)) {
        throw new Error("The extraction was saved, but read-back verification did not match. Open the saved record for review.");
      }
      if (stored.stale) throw new Error("The extraction was saved, but its source changed. Reload the source before preparing another extraction.");
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed. Retry the same submission.");
    } finally { setBusy(false); }
  }

  return <ReviewWorkflow eyebrow="Carousel archive" title="Import an extraction">
    <ReviewSection title="Source">
      <button className="admin-form-button admin-form-button--secondary" type="button" disabled={busy} onClick={loadSource}>Load source</button>
      {source ? <>
        <label className="admin-field">Source JSON<textarea readOnly rows={12} value={sourceJson} /></label>
        <ul>{source.source.mediaAssets.map(asset => <li key={asset.id}>
          {asset.cachedUrl ? <a href={asset.cachedUrl} target="_blank" rel="noreferrer">Open slide {asset.sortOrder + 1}</a> : <span>Slide {asset.sortOrder + 1} image unavailable</span>} — {asset.id}
        </li>)}</ul>
      </> : <p>Load the source to retrieve its current fingerprint and cached slides.</p>}
    </ReviewSection>
    <ReviewSection title="Extraction JSON">
      {canSubmit ? <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label className="admin-field">JSON file
            <input type="file" accept=".json,application/json" onChange={async event => {
              const file = event.target.files?.[0];
              if (!file) return;
              setError("");
              if (file.size > carouselImportLimit) { setError("Choose a JSON file smaller than 2 MiB."); return; }
              try { setPayload(await file.text()); } catch { setError("The file could not be read. Choose it again."); }
            }} />
          </label>
          <label className="admin-field">Extraction JSON
            <textarea required rows={18} value={payload} onChange={event => setPayload(event.target.value)} />
          </label>
          <p>Include extractor, rawOutput and document. The selected saint, carousel and source fingerprint are supplied when omitted. This form supplies a request ID and keeps it for retries. Imports enter private review.</p>
          <button className="admin-form-button" type="submit" disabled={!source || busy}>{busy ? "Saving…" : "Save extraction"}</button>
        </fieldset>
      </form> : <p>Your account can read sources. Saving requires long-form editing permission.</p>}
      {error ? <p role="alert">{error}</p> : null}
      {savedId ? <div role="status">
        <p>{verified ? "Saved and verified." : "Saved."} Extraction ID {savedId}</p>
        <Link href={("/admin/instagram/extractions/" + savedId) as Route}>Open saved extraction</Link>
      </div> : null}
    </ReviewSection>
  </ReviewWorkflow>;
}
