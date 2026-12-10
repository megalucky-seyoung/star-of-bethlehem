// Builds src/data/stars.json and src/data/constellations.json.
// Usage: node scripts/build-catalog.mjs <hygdata_v41.csv> <stellarium modern index.json>
//   HYG Database v4.1 (CC BY-SA 4.0): https://github.com/astronexus/HYG-Database
//   Stellarium "modern" sky culture: https://github.com/Stellarium/stellarium/tree/master/skycultures/modern
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const [hygPath, culturePath] = process.argv.slice(2);
if (!hygPath || !culturePath) {
  console.error("usage: node scripts/build-catalog.mjs <hyg.csv> <index.json>");
  process.exit(1);
}

const MAG_LIMIT = 6.0;

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === "," && !q) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const culture = JSON.parse(readFileSync(culturePath, "utf8"));
const lineHips = new Set();
for (const c of culture.constellations) for (const l of c.lines) for (const h of l) lineHips.add(h);

const rows = readFileSync(hygPath, "utf8").split(/\r?\n/);
const header = parseCsvLine(rows[0]);
const col = Object.fromEntries(header.map((h, i) => [h, i]));

const stars = [];
const seen = new Set();
for (let i = 1; i < rows.length; i++) {
  if (!rows[i]) continue;
  const r = parseCsvLine(rows[i]);
  const hip = Number(r[col.hip]) || 0;
  const mag = Number(r[col.mag]);
  if (r[col.proper] === "Sol") continue;
  if (!(mag <= MAG_LIMIT || (hip && lineHips.has(hip)))) continue;
  if (hip && seen.has(hip)) continue;
  if (hip) seen.add(hip);
  stars.push([
    +(Number(r[col.ra]) * 15).toFixed(5), // RA J2000, degrees
    +Number(r[col.dec]).toFixed(5), // Dec J2000, degrees
    +Number(r[col.pmra]).toFixed(2), // mu_alpha* (mas/yr, includes cos dec)
    +Number(r[col.pmdec]).toFixed(2), // mu_delta (mas/yr)
    +mag.toFixed(2),
    +(Number(r[col.ci]) || 0.6).toFixed(2), // B-V
    hip,
    r[col.proper] || "",
  ]);
}
stars.sort((a, b) => a[4] - b[4]);

const constellations = culture.constellations.map((c) => ({
  abbr: c.id.split(" ").pop(),
  name: c.common_name?.native ?? "",
  lines: c.lines,
}));

mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/stars.json", JSON.stringify(stars));
writeFileSync("src/data/constellations.json", JSON.stringify(constellations));
const missing = [...lineHips].filter((h) => !seen.has(h));
console.log(`stars: ${stars.length}, constellations: ${constellations.length}, missing line stars: ${missing.length}`);
