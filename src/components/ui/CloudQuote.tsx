"use client";

import { useRef, useState, type FormEvent } from "react";
import { useConfiguratorStore } from "@/store/useConfiguratorStore";
import { listQuoteDrafts, readQuoteDraft, signInSeller, snapshotDraft,
  writeQuoteDraft, type DraftListItem } from "@/lib/quoteDrafts";

export function useCloudQuote() {
  const [session, setSession] = useState<{ token: string; email: string }>();
  const [drafts, setDrafts] = useState<DraftListItem[]>([]);
  const [id, setId] = useState<string>();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const pendingId = useRef<string | undefined>(undefined);

  async function run(action: () => Promise<void>) {
    if (saving.current) return false;
    saving.current = true;
    setPending(true);
    setNotice("");
    try {
      await action();
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The request failed.");
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return {
    session, drafts, id, notice, pending,
    async signIn(email: string, password: string) {
      return run(async () => {
        const token = await signInSeller(email, password);
        const existing = await listQuoteDrafts(token);
        setSession({ token, email });
        setDrafts(existing);
        setNotice("Signed in. Choose a draft to reopen or save this configuration.");
      });
    },
    signOut() {
      if (saving.current) return;
      setSession(undefined);
      setDrafts([]);
      setId(undefined);
      pendingId.current = undefined;
      setNotice("Signed out. Refresh the page to clear the current configuration.");
    },
    async open(draftId: string) {
      if (!session) return;
      await run(async () => {
        const draft = await readQuoteDraft(session.token, draftId);
        useConfiguratorStore.getState().restoreDraft(draft);
        setId(draftId);
        pendingId.current = undefined;
        setNotice("Draft opened across Info, Configuration and Export.");
      });
    },
    async save(proposal?: unknown, copy = false) {
      if (!session) return false;
      return run(async () => {
        const draft = snapshotDraft(useConfiguratorStore.getState());
        const quoteId = pendingId.current ?? (copy ? undefined : id) ?? crypto.randomUUID();
        pendingId.current = quoteId;
        await writeQuoteDraft(session.token, quoteId, draft, proposal);
        setId(quoteId);
        pendingId.current = undefined;
        try {
          setDrafts(await listQuoteDrafts(session.token));
          setNotice("Quote saved to Supabase.");
        } catch {
          setNotice("Quote saved. Sign in again to refresh the draft list.");
        }
      });
    },
  };
}

export function CloudQuoteControls({ cloud }: { cloud: ReturnType<typeof useCloudQuote> }) {
  const [selection, setSelection] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const success = await cloud.signIn(String(data.get("email")), String(data.get("password")));
    if (success) form.reset();
  }

  return (
    <div className="no-print border-t border-slate-200 px-4 py-2 text-sm">
      {cloud.session ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="action" disabled={cloud.pending} onClick={() => void cloud.save()}>
            Save draft
          </button>
          {cloud.id && <button type="button" className="action" disabled={cloud.pending} onClick={() => void cloud.save(undefined, true)}>
            Save as new draft
          </button>}
          <select aria-label="Saved quote drafts" value={selection} onChange={(event) => setSelection(event.target.value)} className="rounded border p-1">
            <option value="">Choose a saved draft</option>
            {cloud.drafts.map((draft) => <option key={draft.id} value={draft.id}>
              {draft.customer_name || "Unnamed customer"} · {new Date(draft.updated_at).toLocaleString()}
            </option>)}
          </select>
          <button type="button" className="action" disabled={cloud.pending || !selection} onClick={() => void cloud.open(selection)}>
            Open draft
          </button>
          <button type="button" className="action" disabled={cloud.pending} onClick={cloud.signOut}>Sign out</button>
        </div>
      ) : (
        <details>
          <summary className="cursor-pointer">Sign in to save quotes</summary>
          <form onSubmit={submit} className="flex flex-wrap items-center gap-2 py-2">
            <input name="email" type="email" aria-label="Seller email" placeholder="Seller email" autoComplete="username" required className="rounded border p-1" />
            <input name="password" type="password" aria-label="Seller password" placeholder="Seller password" autoComplete="current-password" required className="rounded border p-1" />
            <button type="submit" className="action" disabled={cloud.pending}>Sign in</button>
          </form>
        </details>
      )}
      <p role="status">{cloud.pending ? "Contacting Supabase…" : cloud.notice}</p>
    </div>
  );
}
