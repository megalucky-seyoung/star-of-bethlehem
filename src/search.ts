import * as A from "astronomy-engine";
import { starVectorOfDate } from "./astro";

/** Geocentric of-date vector of a body (separations are reported geocentrically, as in the literature). */
export function geoVector(body: A.Body, ut: number): A.Vector {
  const time = A.MakeTime(ut);
  const v = A.GeoVector(body, time, true);
  return A.RotateVector(A.Rotation_EQJ_EQD(time), v);
}

export type Target =
  | { kind: "body"; body: A.Body }
  | { kind: "star"; ra: number; dec: number; pmra: number; pmdec: number };

export function targetVector(t: Target, ut: number): A.Vector {
  return t.kind === "body" ? geoVector(t.body, ut) : starVectorOfDate(t.ra, t.dec, t.pmra, t.pmdec, ut);
}

export function separationDeg(a: Target, b: Target, ut: number): number {
  return A.AngleBetween(targetVector(a, ut), targetVector(b, ut));
}

export interface Approach {
  ut: number;
  sepDeg: number;
}

/**
 * Finds local minima of the separation between two targets in [ut0, ut1],
 * scanning at `stepDays` and refining each minimum by golden-section search.
 */
export function findApproaches(a: Target, b: Target, ut0: number, ut1: number, stepDays = 1): Approach[] {
  const f = (t: number) => separationDeg(a, b, t);
  const res: Approach[] = [];
  let p0 = f(ut0);
  let p1 = f(ut0 + stepDays);
  for (let t = ut0 + stepDays; t + stepDays <= ut1; t += stepDays) {
    const p2 = f(t + stepDays);
    if (p1 <= p0 && p1 <= p2) {
      let lo = t - stepDays;
      let hi = t + stepDays;
      const g = (Math.sqrt(5) - 1) / 2;
      let x1 = hi - g * (hi - lo);
      let x2 = lo + g * (hi - lo);
      let f1 = f(x1);
      let f2 = f(x2);
      for (let i = 0; i < 40; i++) {
        if (f1 < f2) {
          hi = x2;
          x2 = x1;
          f2 = f1;
          x1 = hi - g * (hi - lo);
          f1 = f(x1);
        } else {
          lo = x1;
          x1 = x2;
          f1 = f2;
          x2 = lo + g * (hi - lo);
          f2 = f(x2);
        }
      }
      const ut = (lo + hi) / 2;
      res.push({ ut, sepDeg: f(ut) });
    }
    p0 = p1;
    p1 = p2;
  }
  return res;
}

/** Ecliptic longitude conjunctions (in true ecliptic of date) between two targets: times when Δλ crosses 0. */
export function findLongitudeConjunctions(a: Target, b: Target, ut0: number, ut1: number, stepDays = 1): number[] {
  const dLon = (t: number) => {
    const time = A.MakeTime(t);
    const rot = A.Rotation_EQD_ECT(time);
    const la = A.SphereFromVector(A.RotateVector(rot, targetVector(a, t))).lon;
    const lb = A.SphereFromVector(A.RotateVector(rot, targetVector(b, t))).lon;
    let d = la - lb;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };
  const out: number[] = [];
  let prev = dLon(ut0);
  for (let t = ut0 + stepDays; t <= ut1; t += stepDays) {
    const cur = dLon(t);
    if (Math.sign(cur) !== Math.sign(prev) && Math.abs(cur - prev) < 90) {
      let lo = t - stepDays;
      let hi = t;
      let flo = prev;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        const fm = dLon(mid);
        if (Math.sign(fm) === Math.sign(flo)) {
          lo = mid;
          flo = fm;
        } else hi = mid;
      }
      out.push((lo + hi) / 2);
    }
    prev = cur;
  }
  return out;
}
