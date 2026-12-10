import { describe, expect, it } from "vitest";
import * as A from "astronomy-engine";
import { julianCalendarToJD, jdToJulianCalendar, localToUtDays, SITES, starVectorOfDate } from "./astro";
import { findApproaches, findLongitudeConjunctions, type Target } from "./search";
import { REGULUS } from "./events";

const ut = (y: number, m: number, d: number) => julianCalendarToJD(y, m, d) - 2451545;
const body = (b: A.Body): Target => ({ kind: "body", body: b });
const regulus: Target = { kind: "star", ...REGULUS };
const dateOf = (u: number) => {
  const c = jdToJulianCalendar(u + 2451545);
  return [c.year, c.month, c.day];
};

describe("Julian calendar", () => {
  it("matches Meeus examples", () => {
    expect(julianCalendarToJD(-4712, 1, 1.5)).toBe(0);
    expect(julianCalendarToJD(333, 1, 27.5)).toBe(1842713);
    expect(julianCalendarToJD(-1000, 7, 12.5)).toBe(1356001);
  });
  it("round-trips", () => {
    for (const jd of [1719000.5, 1720000.3, 1721423.5]) {
      const c = jdToJulianCalendar(jd);
      expect(julianCalendarToJD(c.year, c.month, c.day) + c.fraction).toBeCloseTo(jd, 6);
    }
  });
  it("applies local mean time", () => {
    const u = localToUtDays({ year: -1, month: 6, day: 17, hour: 12, minute: 0 }, SITES[0]);
    expect((u - ut(-1, 6, 17)) * 24).toBeCloseTo(12 - 35.2354 / 15, 6);
  });
});

describe("precession", () => {
  it("moves Regulus about 28° in RA of date back to 2 BC", () => {
    const v = starVectorOfDate(REGULUS.ra, REGULUS.dec, REGULUS.pmra, REGULUS.pmdec, ut(-1, 1, 1));
    const eq = A.EquatorFromVector(v);
    // Regulus J2000 RA 10h08m; 2000 years of precession ≈ −1h50m in RA
    expect(eq.ra).toBeGreaterThan(8.1);
    expect(eq.ra).toBeLessThan(8.5);
  });
});

describe("candidate events reported in the literature", () => {
  it("7 BC Jupiter–Saturn triple conjunction: late May, ~1 Oct, early Dec", () => {
    const t = findLongitudeConjunctions(body(A.Body.Jupiter), body(A.Body.Saturn), ut(-6, 1, 1), ut(-5, 3, 1));
    expect(t.map(dateOf)).toEqual([
      [-6, 5, 28],
      [-6, 10, 2],
      [-6, 12, 4],
    ]);
  });
  it("Jupiter–Regulus: 14 Sep 3 BC, 17 Feb 2 BC, 8 May 2 BC", () => {
    const t = findLongitudeConjunctions(body(A.Body.Jupiter), regulus, ut(-2, 6, 1), ut(-1, 9, 1));
    expect(t.map(dateOf)).toEqual([
      [-2, 9, 14],
      [-1, 2, 17],
      [-1, 5, 8],
    ]);
  });
  it("Jupiter–Venus: 12 Aug 3 BC (~4′) and 17 Jun 2 BC (<2′)", () => {
    const a = findApproaches(body(A.Body.Jupiter), body(A.Body.Venus), ut(-2, 1, 1), ut(-1, 12, 31)).filter(
      (x) => x.sepDeg < 0.2,
    );
    expect(a.map((x) => dateOf(x.ut))).toEqual([
      [-2, 8, 12],
      [-1, 6, 17],
    ]);
    expect(a[0].sepDeg * 60).toBeLessThan(6);
    expect(a[1].sepDeg * 60).toBeLessThan(2);
  });
});
