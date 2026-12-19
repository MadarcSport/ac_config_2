import type { useConfiguratorStore } from "@/store/useConfiguratorStore";

type Store = ReturnType<typeof useConfiguratorStore.getState>;
type DraftState = Pick<Store, "customerInfo" | "floors" | "rooms" | "outdoorUnit" |
  "catalog" | "overrides" | "product" | "prices" | "selectedFloorId" | "selectedRoomId">;

export type QuoteDraft = DraftState & { version: 1 };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://xobbwbywbqokpskdyxcl.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_9yNF6uaqwtgm_OUpyTwXew_DU5mZ_A0";

export function snapshotDraft(state: Store): QuoteDraft {
  const { customerInfo, floors, rooms, outdoorUnit, catalog, overrides,
    product, prices, selectedFloorId, selectedRoomId } = state;
  return { version: 1, customerInfo, floors, rooms, outdoorUnit, catalog, overrides,
    product, prices, selectedFloorId, selectedRoomId };
}

async function request<T>(path: string, init?: RequestInit, token?: string) {
  const headers = new Headers(init?.headers);
  headers.set("apikey", key);
  if (init?.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url + path, { ...init, headers, cache: "no-store" });
  if (response.status === 401 && token) throw new Error("Session expired. Sign out and sign in again.");
  if (!response.ok) throw new Error(token
    ? "Supabase could not complete the draft request."
    : "Sign-in failed. Check your seller email and password.");
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function signInSeller(email: string, password: string) {
  const { access_token } = await request<{ access_token: string }>(
    "/auth/v1/token?grant_type=password",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  return access_token;
}

export type DraftListItem = { id: string; updated_at: string; customer_name: string | null };
const endpoint = "/rest/v1/quote_drafts";

export function listQuoteDrafts(token: string) {
  return request<DraftListItem[]>(
    endpoint + "?select=id,updated_at,customer_name:draft->customerInfo->>name&order=updated_at.desc",
    undefined, token,
  );
}

export async function readQuoteDraft(token: string, id: string) {
  const [row] = await request<{ draft: QuoteDraft }[]>(
    endpoint + "?select=draft&id=eq." + encodeURIComponent(id), undefined, token,
  );
  const draft = row?.draft;
  if (!draft || draft.version !== 1 || !Array.isArray(draft.floors) ||
    !draft.floors.length || !Array.isArray(draft.rooms) || !draft.catalog?.rates ||
    !draft.customerInfo || !draft.outdoorUnit || !draft.prices || !draft.overrides) {
    throw new Error("The draft is missing or uses an unsupported format.");
  }
  return draft;
}

export async function writeQuoteDraft(token: string, id: string, draft: QuoteDraft, proposal?: unknown) {
  const payload = { draft, ...(proposal === undefined ? {} : { proposal }) };
  const headers = { Prefer: "return=representation" };
  const rows = await request<{ id: string }[]>(endpoint + "?select=id&id=eq." + encodeURIComponent(id), {
    method: "PATCH", headers, body: JSON.stringify(payload),
  }, token);
  if (rows[0]?.id === id) return;
  const [row] = await request<{ id: string }[]>(endpoint + "?select=id", {
    method: "POST", headers, body: JSON.stringify({ id, ...payload }),
  }, token);
  if (row?.id !== id) throw new Error("Supabase did not confirm the save.");
}
