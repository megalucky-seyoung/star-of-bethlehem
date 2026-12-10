import type { HorizontalPos } from "./astro";

export interface Camera {
  az: number; // view center azimuth, degrees
  alt: number; // view center altitude, degrees
  fov: number; // horizontal field of view, degrees
}

const DEG = Math.PI / 180;

type V3 = [number, number, number];

/** Horizontal unit vector in (north, east, up) components. */
export function horVec(az: number, alt: number): V3 {
  const ca = Math.cos(alt * DEG);
  return [ca * Math.cos(az * DEG), ca * Math.sin(az * DEG), Math.sin(alt * DEG)];
}

function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Stereographic projection of the horizontal sphere around the camera direction. */
export class Projector {
  private f: V3;
  private r: V3;
  private u: V3;
  private scale: number;
  constructor(
    cam: Camera,
    readonly width: number,
    readonly height: number,
  ) {
    this.f = horVec(cam.az, cam.alt);
    this.r = horVec(cam.az + 90, 0);
    this.u = cross(this.f, this.r);
    this.scale = width / 2 / (2 * Math.tan((cam.fov * DEG) / 4));
  }

  /** Returns [x, y] in CSS pixels, or null when the point is behind the viewer. */
  project(az: number, alt: number): [number, number] | null {
    return this.projectVec(horVec(az, alt));
  }

  projectVec(p: V3): [number, number] | null {
    const z = p[0] * this.f[0] + p[1] * this.f[1] + p[2] * this.f[2];
    if (z < -0.6) return null;
    const x = p[0] * this.r[0] + p[1] * this.r[1] + p[2] * this.r[2];
    const y = p[0] * this.u[0] + p[1] * this.u[1] + p[2] * this.u[2];
    const k = (2 / (1 + z)) * this.scale;
    return [this.width / 2 + x * k, this.height / 2 - y * k];
  }

  /** Inverse projection: screen pixel → horizontal coordinates. */
  unproject(sx: number, sy: number): HorizontalPos {
    const X = (sx - this.width / 2) / this.scale / 2;
    const Y = -(sy - this.height / 2) / this.scale / 2;
    const r2 = X * X + Y * Y;
    const z = (1 - r2) / (1 + r2);
    const x = 2 * X / (1 + r2);
    const y = 2 * Y / (1 + r2);
    const p: V3 = [
      x * this.r[0] + y * this.u[0] + z * this.f[0],
      x * this.r[1] + y * this.u[1] + z * this.f[1],
      x * this.r[2] + y * this.u[2] + z * this.f[2],
    ];
    const alt = Math.asin(Math.max(-1, Math.min(1, p[2]))) / DEG;
    let az = Math.atan2(p[1], p[0]) / DEG;
    if (az < 0) az += 360;
    return { az, alt };
  }

  pixelsPerDegree(): number {
    return (this.scale * 2 * Math.tan(DEG / 4)) * 2;
  }
}

/** Approximate star colour from B−V index. */
export function bvToColor(bv: number): string {
  const t = Math.max(-0.4, Math.min(2.0, bv));
  let r: number, g: number, b: number;
  if (t < 0) {
    r = 0.75 + 0.25 * (t + 0.4) / 0.4;
    g = 0.83 + 0.17 * (t + 0.4) / 0.4;
    b = 1;
  } else if (t < 0.6) {
    r = 1;
    g = 1 - 0.1 * (t / 0.6);
    b = 1 - 0.25 * (t / 0.6);
  } else {
    const s = (t - 0.6) / 1.4;
    r = 1;
    g = 0.9 - 0.3 * s;
    b = 0.75 - 0.45 * s;
  }
  return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
}

/** 0 = full night (sun below −18°), 1 = day (sun above +2°). */
export function skyBrightness(sunAlt: number): number {
  return Math.max(0, Math.min(1, (sunAlt + 18) / 20));
}

export function skyColor(level: number): string {
  // night → astronomical twilight → civil twilight → day
  const stops: [number, [number, number, number]][] = [
    [0, [3, 5, 14]],
    [0.45, [12, 20, 44]],
    [0.8, [48, 72, 118]],
    [1, [92, 140, 200]],
  ];
  let i = 0;
  while (i < stops.length - 2 && level > stops[i + 1][0]) i++;
  const [l0, c0] = stops[i];
  const [l1, c1] = stops[i + 1];
  const t = Math.max(0, Math.min(1, (level - l0) / (l1 - l0)));
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Faintest visible magnitude for a sky brightness level. */
export function limitingMagnitude(level: number): number {
  return 6.2 - level * 9.2; // night 6.2, day −3 (only Venus/Jupiter shine through near sunset)
}
