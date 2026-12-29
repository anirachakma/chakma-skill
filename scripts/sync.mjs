// Sync data/chakma.json -> Supabase (public read) and check Firebase project.
// Write access needs SUPABASE_SERVICE_KEY / FIREBASE_TOKEN in GitHub Secrets.
import fs from "fs";
const config = JSON.parse(fs.readFileSync("config.json", "utf8"));
const data = JSON.parse(fs.readFileSync("data/chakma.json", "utf8"));

const res = await fetch(`${config.supabase.url}/rest/v1/${config.supabase.table}?select=chakma,english&limit=1`, {
  headers: { apikey: config.supabase.publishableKey }
});
console.log("Supabase read:", res.status, await res.text());

if (process.env.SUPABASE_SERVICE_KEY) {
  const up = await fetch(`${config.supabase.url}/rest/v1/${config.supabase.table}?on_conflict=chakma,english`, {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates"
    },
    body: JSON.stringify(data)
  });
  console.log("Supabase sync:", up.status);
} else {
  console.log("SUPABASE_SERVICE_KEY secret not set, read-only check done.");
}
console.log("Firebase project:", config.firebase.projectId, config.firebase.collections.join(", "));
