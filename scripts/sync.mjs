// Sync simple data/chakma.json -> Firebase (exact docs) and Supabase notes.
// Firebase: entries 617, grammar 32, lessons 384 (existing membership), words 27.
import fs from "fs";
const config = JSON.parse(fs.readFileSync("config.json", "utf8"));
const raw = JSON.parse(fs.readFileSync("data/chakma.json", "utf8"));
const entries = Array.isArray(raw) ? raw : raw.entries;
const byId = new Map(entries.map((e) => [e.id, e]));
if (entries.length !== 617 || byId.size !== 617) throw new Error(`entries ${entries.length}/${byId.size}`);
if (!entries.every((e) => e.version === "1.4.0")) throw new Error("not all version 1.4.0");
const types = {}; for (const e of entries) types[e.type] = (types[e.type] || 0) + 1;
console.log("entries", entries.length, "types", types);
const project = config.firebase.projectId;
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
if (!process.env.FIREBASE_TOKEN && config.firebase.apiKey) {
  try {
    const ar = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${config.firebase.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
    const aj = await ar.json();
    if (aj.idToken) { process.env.FIREBASE_TOKEN = aj.idToken; console.log("Firebase anonymous auth ok"); }
    else console.log("Firebase anonymous auth", ar.status, JSON.stringify(aj).slice(0, 300));
  } catch (e) { console.log("Firebase auth error", e.message); }
}
const headers = { "Content-Type": "application/json" };
if (process.env.FIREBASE_TOKEN) headers.Authorization = `Bearer ${process.env.FIREBASE_TOKEN}`;
async function req(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${opts.method || "GET"} ${url} ${r.status} ${t.slice(0, 500)}`);
  return t ? JSON.parse(t) : {};
}
async function listIds(col) {
  const ids = []; let pageToken = "";
  do {
    const q = new URLSearchParams({ pageSize: "1000" });
    if (pageToken) q.set("pageToken", pageToken);
    const d = await req(`${base}/${col}?${q}`);
    for (const doc of d.documents || []) ids.push(doc.name.split("/").pop());
    pageToken = d.nextPageToken || "";
  } while (pageToken);
  return ids;
}
const val = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { doubleValue: v } : v === null ? { nullValue: null } : { stringValue: String(v) };
const fields = (e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, val(v)]));
async function replaceCollection(col, wantIds, wantCount) {
  const existing = await listIds(col);
  const want = [...new Set(wantIds)];
  console.log(col, "existing", existing.length, "want", want.length);
  if (want.length !== wantCount) throw new Error(`${col} want ${wantCount}, got ${want.length}`);
  const missing = want.filter((id) => !byId.has(id));
  if (missing.length) throw new Error(`${col} ids not in data: ${missing.join(",")}`);
  const writes = want.map((id) => ({ update: { name: `projects/${project}/databases/(default)/documents/${col}/${id}`, fields: fields(byId.get(id)) } }));
  for (const id of existing) if (!want.includes(id)) writes.push({ delete: `projects/${project}/databases/(default)/documents/${col}/${id}` });
  for (let i = 0; i < writes.length; i += 400) { await req(`${base}:commit`, { method: "POST", body: JSON.stringify({ writes: writes.slice(i, i + 400) }) }); console.log(col, "committed", Math.min(i + 400, writes.length), "/", writes.length); }
  const after = await listIds(col);
  console.log(col, "after", after.length);
  if (after.length !== wantCount || !want.every((id) => after.includes(id))) throw new Error(`${col} verify failed`);
  const sample = await req(`${base}/${col}/${want[0]}`);
  console.log(col, "sample", want[0], "keys", Object.keys(sample.fields || {}).sort().join(","), "version", sample.fields?.version?.stringValue);
  if (sample.fields?.version?.stringValue !== "1.4.0") throw new Error(`${col} sample version wrong`);
}
try { const lessonIds = await listIds("chakma_lessons");
await replaceCollection("chakma_entries", entries.map((e) => e.id), 617);
await replaceCollection("chakma_grammar", entries.filter((e) => e.type === "grammar").map((e) => e.id), 32);
await replaceCollection("chakma_lessons", lessonIds, 384);
await replaceCollection("chakma_words", entries.filter((e) => e.type === "word").map((e) => e.id), 27); } catch (e) { console.log("Firebase sync failed", e.message); }
const sb = config.supabase;
if (process.env.SUPABASE_SERVICE_KEY) {
  const h = { apikey: process.env.SUPABASE_SERVICE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" };
  let r = await fetch(`${sb.url}/rest/v1/${sb.table}?id=not.is.null`, { method: "DELETE", headers: h });
  if (!r.ok) throw new Error(`Supabase delete ${r.status} ${await r.text()}`);
  const rows = entries.map((e) => ({ chakma: e.chakma, english: e.english, category: e.type, source: e.source, verified: e.verified, notes: JSON.stringify(e) }));
  for (let i = 0; i < rows.length; i += 200) { r = await fetch(`${sb.url}/rest/v1/${sb.table}`, { method: "POST", headers: h, body: JSON.stringify(rows.slice(i, i + 200)) }); if (!r.ok) throw new Error(`Supabase insert ${r.status} ${await r.text()}`); }
  console.log("Supabase notes replaced", rows.length);
} else {
  const r = await fetch(`${sb.url}/rest/v1/${sb.table}?select=id&limit=1`, { headers: { apikey: sb.publishableKey, Prefer: "count=exact" } });
  console.log("Supabase read", r.status, "content-range", r.headers.get("content-range"));
}
console.log("SYNC OK v1.4.0");
