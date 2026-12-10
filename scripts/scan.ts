// Prints candidate-event dates computed by the engine (run: bun scripts/scan.ts).
import * as A from "astronomy-engine";
import { julianCalendarToJD, jdToJulianCalendar, yearLabel } from "../src/astro";
import { findApproaches, findLongitudeConjunctions, separationDeg, type Target } from "../src/search";

const ut = (y: number, m: number, d: number) => julianCalendarToJD(y, m, d) - 2451545;
const fmt = (u: number) => {
  const c = jdToJulianCalendar(u + 2451545);
  const h = c.fraction * 24;
  return `${yearLabel(c.year)} ${c.month}월 ${c.day}일 ${h.toFixed(1)}h UT`;
};
const body = (b: A.Body): Target => ({ kind: "body", body: b });
const regulus: Target = { kind: "star", ra: 152.09298, dec: 11.96721, pmra: -249.4, pmdec: 4.91 };

console.log("== 목성–토성 황경 합 (기원전 7년) ==");
for (const t of findLongitudeConjunctions(body(A.Body.Jupiter), body(A.Body.Saturn), ut(-6, 1, 1), ut(-5, 3, 1)))
  console.log(fmt(t), "sep", separationDeg(body(A.Body.Jupiter), body(A.Body.Saturn), t).toFixed(3), "deg");

console.log("== 목성–금성 최근접 (기원전 3–2년) ==");
for (const a of findApproaches(body(A.Body.Jupiter), body(A.Body.Venus), ut(-2, 1, 1), ut(-1, 12, 31)))
  if (a.sepDeg < 2) console.log(fmt(a.ut), (a.sepDeg * 60).toFixed(1), "arcmin");

console.log("== 목성–레굴루스 황경 합 (기원전 3–2년) ==");
for (const t of findLongitudeConjunctions(body(A.Body.Jupiter), regulus, ut(-2, 6, 1), ut(-1, 9, 1)))
  console.log(fmt(t), "sep", separationDeg(body(A.Body.Jupiter), regulus, t).toFixed(3), "deg");

console.log("== 달–목성 (기원전 6년 4월) ==");
for (const a of findApproaches(body(A.Body.Moon), body(A.Body.Jupiter), ut(-5, 3, 1), ut(-5, 5, 1), 0.25))
  console.log(fmt(a.ut), (a.sepDeg * 60).toFixed(1), "arcmin (geocentric)");

console.log("== 목성·토성·화성 집결 (기원전 6년 2–3월) ==");
for (let d = 1; d <= 60; d += 10) {
  const t = ut(-5, 2, d);
  console.log(
    fmt(t),
    "J-S",
    separationDeg(body(A.Body.Jupiter), body(A.Body.Saturn), t).toFixed(1),
    "J-M",
    separationDeg(body(A.Body.Jupiter), body(A.Body.Mars), t).toFixed(1),
  );
}
