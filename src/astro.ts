import * as A from "astronomy-engine";

/** Calendar date in the proleptic Julian calendar, astronomical year numbering (1 BC = 0, 7 BC = -6). */
export interface JulianDate {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // local mean time, fractional hours allowed
  minute: number;
}

export interface Site {
  id: string;
  name: string;
  latitude: number;
  longitude: number; // east positive
  height: number;
}

export const SITES: Site[] = [
  { id: "jerusalem", name: "예루살렘", latitude: 31.7781, longitude: 35.2354, height: 754 },
  { id: "bethlehem", name: "베들레헴", latitude: 31.7054, longitude: 35.2024, height: 775 },
];

/** Julian Day of a Julian-calendar date at 0h UT (Meeus, Astronomical Algorithms ch. 7, B = 0). */
export function julianCalendarToJD(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day - 1524.5;
}

/** Inverse of julianCalendarToJD (Meeus ch. 7, Julian calendar branch). */
export function jdToJulianCalendar(jd: number): { year: number; month: number; day: number; fraction: number } {
  const z = Math.floor(jd + 0.5);
  const f = jd + 0.5 - z;
  const b = z + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  return { year, month, day, fraction: f };
}

/** Days since J2000 (UT) for a local-mean-time Julian-calendar date at a site's longitude. */
export function localToUtDays(d: JulianDate, site: Site): number {
  const jd0 = julianCalendarToJD(d.year, d.month, d.day);
  const lmtHours = d.hour + d.minute / 60;
  const utHours = lmtHours - site.longitude / 15;
  return jd0 + utHours / 24 - 2451545.0;
}

export function utDaysToLocal(ut: number, site: Site): JulianDate {
  const jdLocal = ut + 2451545.0 + site.longitude / 15 / 24;
  const { year, month, day, fraction } = jdToJulianCalendar(jdLocal);
  let totalMin = Math.round(fraction * 24 * 60);
  if (totalMin >= 1440) totalMin = 1439;
  return { year, month, day, hour: Math.floor(totalMin / 60), minute: totalMin % 60 };
}

/** "기원전 7년" style label. Astronomical year 0 = 1 BC. */
export function yearLabel(astroYear: number): string {
  return astroYear <= 0 ? `기원전 ${1 - astroYear}년` : `서기 ${astroYear}년`;
}

export function formatLocal(d: JulianDate): string {
  const hh = String(d.hour).padStart(2, "0");
  const mm = String(d.minute).padStart(2, "0");
  return `${yearLabel(d.year)} ${d.month}월 ${d.day}일 ${hh}:${mm}`;
}

export function observerOf(site: Site): A.Observer {
  return new A.Observer(site.latitude, site.longitude, site.height);
}

export interface HorizontalPos {
  az: number; // degrees, clockwise from north
  alt: number; // degrees, refracted
}

export interface BodyState extends HorizontalPos {
  body: A.Body;
  name: string;
  raOfDate: number; // hours, equinox of date
  decOfDate: number; // degrees
  eclLon: number; // true ecliptic longitude of date, degrees (topocentric)
  mag: number;
  vec: A.Vector; // topocentric equatorial-of-date vector (for separations)
  con: string; // IAU constellation abbreviation
  phaseFraction?: number;
  phaseAngle?: number;
}

export const BODIES: { body: A.Body; name: string; color: string }[] = [
  { body: A.Body.Sun, name: "태양", color: "#ffd75e" },
  { body: A.Body.Moon, name: "달", color: "#e8e8e0" },
  { body: A.Body.Mercury, name: "수성", color: "#c9b79c" },
  { body: A.Body.Venus, name: "금성", color: "#fff6d8" },
  { body: A.Body.Mars, name: "화성", color: "#ff7a4f" },
  { body: A.Body.Jupiter, name: "목성", color: "#ffe4b0" },
  { body: A.Body.Saturn, name: "토성", color: "#e8d49a" },
];

export function bodyStates(ut: number, site: Site): BodyState[] {
  const time = A.MakeTime(ut);
  const obs = observerOf(site);
  const eqdToEct = A.Rotation_EQD_ECT(time);
  return BODIES.map(({ body, name }) => {
    const eq = A.Equator(body, time, obs, true, true);
    const hor = A.Horizon(time, obs, eq.ra, eq.dec, "normal");
    const ect = A.SphereFromVector(A.RotateVector(eqdToEct, eq.vec));
    const illum = A.Illumination(body, time);
    const j2000 = A.Equator(body, time, obs, false, true);
    return {
      con: A.Constellation(j2000.ra, j2000.dec).symbol,
      body,
      name,
      az: hor.azimuth,
      alt: hor.altitude,
      raOfDate: eq.ra,
      decOfDate: eq.dec,
      eclLon: ect.lon,
      mag: illum.mag,
      vec: eq.vec,
      phaseFraction: illum.phase_fraction,
      phaseAngle: illum.phase_angle,
    };
  });
}

/** Angular separation in degrees between two topocentric vectors. */
export function separation(a: A.Vector, b: A.Vector): number {
  return A.AngleBetween(a, b);
}

/**
 * Converts catalog stars (J2000 RA/Dec + proper motion) to horizontal coordinates.
 * Proper motion is applied linearly from J2000; precession and nutation come from
 * the IAU 2006 model inside Rotation_EQJ_HOR.
 */
export function starsToHorizontal(
  stars: ReadonlyArray<readonly [number, number, number, number, ...unknown[]]>,
  ut: number,
  site: Site,
  out: Float32Array, // [az, alt] pairs
): void {
  const time = A.MakeTime(ut);
  const rot = A.Rotation_EQJ_HOR(time, observerOf(site));
  const years = ut / 365.25;
  const deg = Math.PI / 180;
  const r = rot.rot;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const dec = s[1] + (s[3] / 3.6e6) * years;
    const cosDec0 = Math.max(Math.cos(s[1] * deg), 1e-6);
    const ra = s[0] + (s[2] / 3.6e6 / cosDec0) * years;
    const cd = Math.cos(dec * deg);
    const x = cd * Math.cos(ra * deg);
    const y = cd * Math.sin(ra * deg);
    const z = Math.sin(dec * deg);
    const v = new A.Vector(
      r[0][0] * x + r[1][0] * y + r[2][0] * z,
      r[0][1] * x + r[1][1] * y + r[2][1] * z,
      r[0][2] * x + r[1][2] * y + r[2][2] * z,
      time,
    );
    const h = A.HorizonFromVector(v, "normal");
    out[i * 2] = h.lon;
    out[i * 2 + 1] = h.lat;
  }
}

/** Points along the true ecliptic of date, as horizontal coordinates. */
export function eclipticToHorizontal(ut: number, site: Site, stepDeg = 2): HorizontalPos[] {
  const time = A.MakeTime(ut);
  const rot = A.CombineRotation(A.Rotation_ECT_EQD(time), A.Rotation_EQD_HOR(time, observerOf(site)));
  const pts: HorizontalPos[] = [];
  for (let lon = 0; lon <= 360; lon += stepDeg) {
    const v = A.VectorFromSphere(new A.Spherical(0, lon, 1), time);
    const h = A.HorizonFromVector(A.RotateVector(rot, v), "normal");
    pts.push({ az: h.lon, alt: h.lat });
  }
  return pts;
}

/** Converts a J2000 RA/Dec (degrees) to horizontal coordinates (used for fixed markers such as the 5 BC comet). */
export function j2000ToHorizontal(raDeg: number, decDeg: number, ut: number, site: Site): HorizontalPos {
  const time = A.MakeTime(ut);
  const rot = A.Rotation_EQJ_HOR(time, observerOf(site));
  const v = A.VectorFromSphere(new A.Spherical(decDeg, raDeg, 1), time);
  const h = A.HorizonFromVector(A.RotateVector(rot, v), "normal");
  return { az: h.lon, alt: h.lat };
}

/** Topocentric equatorial-of-date vector for a J2000 star with proper motion (for separations). */
export function starVectorOfDate(
  raDeg: number,
  decDeg: number,
  pmra: number,
  pmdec: number,
  ut: number,
): A.Vector {
  const time = A.MakeTime(ut);
  const years = ut / 365.25;
  const dec = decDeg + (pmdec / 3.6e6) * years;
  const ra = raDeg + (pmra / 3.6e6 / Math.cos((decDeg * Math.PI) / 180)) * years;
  const v = A.VectorFromSphere(new A.Spherical(dec, ra, 1), time);
  return A.RotateVector(A.Rotation_EQJ_EQD(time), v);
}

/** Days since J2000 at which a body's of-date RA/Dec is computed, exposed for UI readouts. */
export function siderealInfo(ut: number): { deltaTSeconds: number } {
  const t = A.MakeTime(ut);
  return { deltaTSeconds: (t.tt - t.ut) * 86400 };
}
