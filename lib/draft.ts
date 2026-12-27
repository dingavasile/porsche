/** Ciorna anunțului rămâne doar în acest browser: textul în localStorage, pozele în IndexedDB (sunt prea mari pentru localStorage). */
const DAYS = 30, key = (user: string) => `auto-ciorna-${user}`;
export type Draft<F> = { at: number; step: number; f: F; eq: string[]; vat: boolean; wa: boolean; hist?: { year: string; km: string; text: string }[] };

let open: Promise<IDBDatabase> | null = null;
const db = () => (open ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open("auto-ciorna", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("poze"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
}).catch((e) => { open = null; throw e; }));
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction("poze", mode), r = f(t.objectStore("poze")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
}
export function saveDraft<F>(user: string, d: Omit<Draft<F>, "at">) { try { localStorage.setItem(key(user), JSON.stringify({ ...d, at: Date.now() })); return true; } catch { return false; } }
export const savePhotos = (user: string, photos: string[]) => run("readwrite", (s) => s.put(photos, user)).then(() => true, () => false);
export async function clearDraft(user: string) { try { localStorage.removeItem(key(user)); } catch { /* blocat */ } await run("readwrite", (s) => s.delete(user)).catch(() => {}); }
export async function loadDraft<F>(user: string): Promise<(Draft<F> & { photos: string[] }) | null> {
  let d: Draft<F> | null = null; try { d = JSON.parse(localStorage.getItem(key(user)) ?? "null"); } catch { /* ciornă stricată */ }
  if (!d?.f || !(Date.now() - d.at < DAYS * 864e5)) { await clearDraft(user); return null; }
  const photos = await run<unknown>("readonly", (s) => s.get(user)).catch(() => null);
  return { ...d, photos: Array.isArray(photos) ? photos : [] };
}
