import * as A from "astronomy-engine";
import {
  SITES,
  BODIES,
  bodyStates,
  starsToHorizontal,
  eclipticToHorizontal,
  j2000ToHorizontal,
  starVectorOfDate,
  localToUtDays,
  utDaysToLocal,
  formatLocal,
  siderealInfo,
  observerOf,
  type BodyState,
  type HorizontalPos,
  type JulianDate,
  type Site,
} from "./astro";
import { CANDIDATES, GUEST_STARS, REGULUS, type Candidate, type PairTarget } from "./events";
import { CONSTELLATION_KO, STAR_KO } from "./names";
import { findApproaches, findLongitudeConjunctions, type Target } from "./search";
import { Projector, bvToColor, horVec, limitingMagnitude, skyBrightness, skyColor, type Camera } from "./sky";
import starsRaw from "./data/stars.json";
import constellationsRaw from "./data/constellations.json";

type StarRow = [number, number, number, number, number, number, number, string];
const STARS = starsRaw as StarRow[];
const CONSTELLATIONS = constellationsRaw as { abbr: string; name: string; lines: number[][] }[];
const HIP_INDEX = new Map<number, number>();
STARS.forEach((s, i) => s[6] && HIP_INDEX.set(s[6], i));

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>("sky");
const ctx = canvas.getContext("2d")!;

const state = {
  site: SITES[0] as Site,
  ut: 0,
  cam: { az: 180, alt: 30, fov: 90 } as Camera,
  candidate: null as Candidate | null,
  playing: false,
};

const toggles = {
  lines: $<HTMLInputElement>("t-lines"),
  names: $<HTMLInputElement>("t-names"),
  starnames: $<HTMLInputElement>("t-starnames"),
  ecliptic: $<HTMLInputElement>("t-ecliptic"),
  grid: $<HTMLInputElement>("t-grid"),
  daylight: $<HTMLInputElement>("t-daylight"),
  trail: $<HTMLInputElement>("t-trail"),
  ground: $<HTMLInputElement>("t-ground"),
};

// ---------- computed sky ----------
let bodies: BodyState[] = [];
const starHor = new Float32Array(STARS.length * 2);
let ecliptic: HorizontalPos[] = [];
let trails: { body: A.Body; color: string; pts: { vec: A.Vector; label?: string }[] }[] = [];

function recompute() {
  bodies = bodyStates(state.ut, state.site);
  starsToHorizontal(STARS, state.ut, state.site, starHor);
  ecliptic = eclipticToHorizontal(state.ut, state.site);
  updatePanel();
  draw();
}

function buildTrails() {
  trails = [];
  const c = state.candidate;
  if (!c?.trail) return;
  const base = localToUtDays(c.date, SITES[0]);
  const obs = observerOf(SITES[0]);
  for (const body of c.trail.bodies) {
    const pts: { vec: A.Vector; label?: string }[] = [];
    let lastMonth = -1;
    for (let dd = c.trail.fromDays; dd <= c.trail.toDays; dd += 1) {
      const ut = base + dd;
      const eq = A.Equator(body, A.MakeTime(ut), obs, true, true);
      const local = utDaysToLocal(ut, SITES[0]);
      let label: string | undefined;
      if (body === c.trail.bodies[0] && local.month !== lastMonth && local.day <= 2) {
        label = `${local.month}월`;
        lastMonth = local.month;
      }
      pts.push({ vec: eq.vec, label });
    }
    trails.push({ body, color: BODIES.find((b) => b.body === body)!.color, pts });
  }
}

// ---------- drawing ----------
let W = 0;
let H = 0;
function resize() {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  W = r.width;
  H = r.height;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

interface Hit {
  x: number;
  y: number;
  label: () => string;
}
let hits: Hit[] = [];

function sunAlt() {
  return bodies.find((b) => b.body === A.Body.Sun)?.alt ?? -90;
}

function polyline(p: Projector, pts: HorizontalPos[], maxJump = 400) {
  let prev: [number, number] | null = null;
  ctx.beginPath();
  for (const pt of pts) {
    const s = p.project(pt.az, pt.alt);
    if (s && prev && Math.hypot(s[0] - prev[0], s[1] - prev[1]) < maxJump) ctx.lineTo(s[0], s[1]);
    else if (s) ctx.moveTo(s[0], s[1]);
    prev = s;
  }
  ctx.stroke();
}

function draw() {
  if (!W || !bodies.length) return;
  const p = new Projector(state.cam, W, H);
  const level = toggles.daylight.checked ? skyBrightness(sunAlt()) : 0;
  const magLimit = limitingMagnitude(level) + Math.max(0, (60 - state.cam.fov) / 60) * 0.8;
  hits = [];

  ctx.fillStyle = skyColor(level);
  ctx.fillRect(0, 0, W, H);

  // alt-az grid
  if (toggles.grid.checked) {
    ctx.strokeStyle = "rgba(120,150,200,0.18)";
    ctx.lineWidth = 1;
    for (let alt = 0; alt <= 80; alt += 10) {
      const pts: HorizontalPos[] = [];
      for (let az = 0; az <= 360; az += 2) pts.push({ az, alt });
      polyline(p, pts);
    }
    for (let az = 0; az < 360; az += 15) {
      const pts: HorizontalPos[] = [];
      for (let alt = 0; alt <= 90; alt += 2) pts.push({ az, alt });
      polyline(p, pts);
    }
  }

  // ecliptic
  if (toggles.ecliptic.checked) {
    ctx.strokeStyle = "rgba(245,201,106,0.45)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1;
    polyline(p, ecliptic);
    ctx.setLineDash([]);
  }

  // constellation lines and names
  const starScreen = (i: number) => p.project(starHor[i * 2], starHor[i * 2 + 1]);
  const lineAlpha = 0.5 * (1 - level * 0.8);
  if (toggles.lines.checked || toggles.names.checked) {
    ctx.strokeStyle = `rgba(110,160,230,${lineAlpha})`;
    ctx.lineWidth = 1;
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    for (const c of CONSTELLATIONS) {
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const line of c.lines) {
        let prev: [number, number] | null = null;
        for (const hip of line) {
          const i = HIP_INDEX.get(hip);
          if (i === undefined) continue;
          const v = horVec(starHor[i * 2], starHor[i * 2 + 1]);
          sx += v[0]; sy += v[1]; sz += v[2]; n++;
          const s = starScreen(i);
          if (toggles.lines.checked && s && prev && Math.hypot(s[0] - prev[0], s[1] - prev[1]) < W) {
            ctx.beginPath();
            ctx.moveTo(prev[0], prev[1]);
            ctx.lineTo(s[0], s[1]);
            ctx.stroke();
          }
          prev = s;
        }
      }
      if (toggles.names.checked && n) {
        const len = Math.hypot(sx, sy, sz);
        const s = p.projectVec([sx / len, sy / len, sz / len]);
        if (s && s[0] > -50 && s[0] < W + 50 && s[1] > -20 && s[1] < H + 20) {
          ctx.fillStyle = `rgba(150,190,255,${0.75 * (1 - level * 0.7)})`;
          ctx.fillText(CONSTELLATION_KO[c.abbr] ?? c.name, s[0], s[1]);
        }
      }
    }
  }

  // stars
  const zoom = Math.min(2.2, Math.max(1, 60 / state.cam.fov));
  for (let i = 0; i < STARS.length; i++) {
    const st = STARS[i];
    if (st[4] > magLimit) continue;
    const s = starScreen(i);
    if (!s || s[0] < -5 || s[0] > W + 5 || s[1] < -5 || s[1] > H + 5) continue;
    const r = Math.max(0.6, (magLimit + 1.2 - st[4]) * 0.42) * zoom;
    ctx.fillStyle = bvToColor(st[5]);
    ctx.globalAlpha = Math.min(1, 0.35 + (magLimit - st[4]) * 0.3);
    ctx.beginPath();
    ctx.arc(s[0], s[1], Math.min(r, 4.5 * zoom), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const name = st[7] ? STAR_KO[st[7]] ?? st[7] : "";
    if (toggles.starnames.checked && name && (st[4] < 1.6 || (state.cam.fov < 45 && st[4] < 3))) {
      ctx.fillStyle = "rgba(220,225,240,0.75)";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(name, s[0] + 5, s[1] - 4);
    }
    if (st[4] < 4) {
      const alt = starHor[i * 2 + 1], az = starHor[i * 2];
      hits.push({
        x: s[0],
        y: s[1],
        label: () => `<b>${name || "HIP " + st[6]}</b><br>${st[4].toFixed(2)}등급<br>고도 ${alt.toFixed(1)}° 방위 ${az.toFixed(1)}°`,
      });
    }
  }

  // trails (anchored to the candidate date, projected with the current sky orientation)
  if (toggles.trail.checked && trails.length) {
    const rot = A.Rotation_EQD_HOR(A.MakeTime(state.ut), observerOf(state.site));
    for (const t of trails) {
      ctx.strokeStyle = t.color;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let prev: [number, number] | null = null;
      const labels: [number, number, string][] = [];
      for (const pt of t.pts) {
        const h = A.HorizonFromVector(A.RotateVector(rot, pt.vec), "normal");
        const s = p.project(h.lon, h.lat);
        if (s && prev && Math.hypot(s[0] - prev[0], s[1] - prev[1]) < 200) ctx.lineTo(s[0], s[1]);
        else if (s) ctx.moveTo(s[0], s[1]);
        if (s && pt.label) labels.push([s[0], s[1], pt.label]);
        prev = s;
      }
      ctx.stroke();
      ctx.fillStyle = t.color;
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      for (const [x, y, l] of labels) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(l, x, y + 13);
      }
      ctx.globalAlpha = 1;
    }
  }

  // guest stars (Chinese records)
  for (const g of GUEST_STARS) {
    if (state.ut < g.fromUt || state.ut > g.toUt) continue;
    const h = j2000ToHorizontal(g.raJ2000, g.decJ2000, state.ut, state.site);
    const s = p.project(h.az, h.alt);
    if (!s) continue;
    if (g.kind === "comet") {
      const sun = bodies[0];
      const ss = p.project(sun.az, sun.alt);
      let dx = 0, dy = -1;
      if (ss) {
        dx = s[0] - ss[0];
        dy = s[1] - ss[1];
        const l = Math.hypot(dx, dy) || 1;
        dx /= l;
        dy /= l;
      }
      const len = 6 * p.pixelsPerDegree();
      const grad = ctx.createLinearGradient(s[0], s[1], s[0] + dx * len, s[1] + dy * len);
      grad.addColorStop(0, "rgba(190,240,255,0.8)");
      grad.addColorStop(1, "rgba(190,240,255,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s[0], s[1]);
      ctx.lineTo(s[0] + dx * len, s[1] + dy * len);
      ctx.stroke();
    }
    ctx.fillStyle = "#c8f4ff";
    ctx.beginPath();
    ctx.arc(s[0], s[1], 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9fe6ff";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(g.name, s[0] + 8, s[1] + 14);
    hits.push({ x: s[0], y: s[1], label: () => `<b>${g.name}</b><br>${g.note}<br>고도 ${h.alt.toFixed(1)}°` });
  }

  // Sun, Moon, planets (farthest first so the Moon draws over planets)
  const ppd = p.pixelsPerDegree();
  const labelBoxes: [number, number][] = [];
  for (const b of [...bodies].reverse()) {
    const s = p.project(b.az, b.alt);
    if (!s) continue;
    const meta = BODIES.find((x) => x.body === b.body)!;
    const isDisc = b.body === A.Body.Sun || b.body === A.Body.Moon;
    const r = isDisc ? Math.max(5, 0.26 * ppd) : Math.max(2.2, Math.min(6, 3.2 - b.mag * 0.7));
    if (b.body === A.Body.Moon) drawMoon(s, r, p);
    else {
      if (!isDisc) {
        const glow = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], r * 3);
        glow.addColorStop(0, meta.color + "aa");
        glow.addColorStop(1, meta.color + "00");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s[0], s[1], r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = meta.color;
      ctx.beginPath();
      ctx.arc(s[0], s[1], r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = meta.color;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    let ly = s[1] + 4;
    while (labelBoxes.some(([x, y]) => Math.abs(x - s[0]) < 40 && Math.abs(y - ly) < 13)) ly += 14;
    labelBoxes.push([s[0], ly]);
    ctx.fillText(b.name, s[0] + r + 4, ly);
    hits.push({
      x: s[0],
      y: s[1],
      label: () =>
        `<b>${b.name}</b> (${CONSTELLATION_KO[b.con] ?? b.con})<br>${b.mag.toFixed(1)}등급<br>고도 ${b.alt.toFixed(1)}° 방위 ${b.az.toFixed(1)}°`,
    });
  }

  // ground
  if (toggles.ground.checked) drawGround(p, level);

  // cardinal labels
  const dirs = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  dirs.forEach((d, i) => {
    const s = p.project(i * 45, 0);
    if (!s || s[0] < 0 || s[0] > W) return;
    ctx.fillStyle = i % 2 ? "rgba(240,200,120,0.6)" : "rgba(240,200,120,0.95)";
    ctx.fillText(d, s[0], Math.min(H - 10, s[1] + 20));
  });

  $<HTMLDivElement>("view-info").textContent =
    `시선 방위 ${state.cam.az.toFixed(0)}° · 고도 ${state.cam.alt.toFixed(0)}° · 시야 ${state.cam.fov.toFixed(0)}° (드래그: 이동, 휠: 확대)`;
}

function drawMoon(s: [number, number], r: number, p: Projector) {
  const moon = bodies.find((b) => b.body === A.Body.Moon)!;
  const sun = bodies.find((b) => b.body === A.Body.Sun)!;
  const k = moon.phaseFraction ?? 1;
  // direction to the Sun on screen (bright limb faces the Sun)
  const toward = p.project(sun.az, sun.alt) ?? (() => {
    const v = horVec(sun.az, sun.alt);
    const m = horVec(moon.az, moon.alt);
    return p.projectVec([m[0] + (v[0] - m[0]) * 0.05, m[1] + (v[1] - m[1]) * 0.05, m[2] + (v[2] - m[2]) * 0.05]);
  })();
  const ang = toward ? Math.atan2(toward[1] - s[1], toward[0] - s[0]) : 0;
  ctx.save();
  ctx.translate(s[0], s[1]);
  ctx.rotate(ang);
  ctx.fillStyle = "#2a2c33";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ecebe2";
  ctx.beginPath();
  // lit half (toward +x = Sun), then terminator ellipse
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  const e = (1 - 2 * k) * r; // terminator semi-axis: +r new, -r full
  ctx.ellipse(0, 0, Math.abs(e), r, 0, Math.PI / 2, -Math.PI / 2, e > 0);
  ctx.fill();
  ctx.restore();
}

function drawGround(p: Projector, level: number) {
  const a = p.project(state.cam.az, 0);
  const b = p.project(state.cam.az + 90, 0);
  const c = p.project(state.cam.az - 90, 0);
  const below = p.project(state.cam.az, -2);
  if (!a || !b || !c || !below) return;
  ctx.fillStyle = level > 0.5 ? "rgba(34,40,32,0.96)" : "rgba(10,13,12,0.96)";
  const circ = circumcircle(a, b, c);
  ctx.beginPath();
  if (!circ || circ.r > 1e6) {
    // horizon is (nearly) a straight line through b and c
    const [x0, y0] = b, [x1, y1] = c;
    const dx = x1 - x0, dy = y1 - y0;
    const nx = -dy, ny = dx;
    const side = Math.sign((below[0] - x0) * nx + (below[1] - y0) * ny);
    const far = 1e5;
    ctx.moveTo(x0 - dx * far, y0 - dy * far);
    ctx.lineTo(x0 + dx * far, y0 + dy * far);
    ctx.lineTo(x0 + dx * far + side * nx * far, y0 + dy * far + side * ny * far);
    ctx.lineTo(x0 - dx * far + side * nx * far, y0 - dy * far + side * ny * far);
    ctx.fill();
  } else {
    const inside = Math.hypot(below[0] - circ.x, below[1] - circ.y) < circ.r;
    if (inside) {
      ctx.arc(circ.x, circ.y, circ.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.rect(-10, -10, W + 20, H + 20);
      ctx.arc(circ.x, circ.y, circ.r, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
    }
  }
  // horizon line
  ctx.strokeStyle = "rgba(240,200,120,0.5)";
  ctx.lineWidth = 1;
  const pts: HorizontalPos[] = [];
  for (let az = 0; az <= 360; az += 1) pts.push({ az, alt: 0 });
  polyline(p, pts);
}

function circumcircle(a: number[], b: number[], c: number[]) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = a[0] ** 2 + a[1] ** 2, b2 = b[0] ** 2 + b[1] ** 2, c2 = c[0] ** 2 + c[1] ** 2;
  const x = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d;
  const y = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
  return { x, y, r: Math.hypot(a[0] - x, a[1] - y) };
}

// ---------- panel ----------
const inputs = {
  bc: $<HTMLInputElement>("in-bc"),
  month: $<HTMLInputElement>("in-month"),
  day: $<HTMLInputElement>("in-day"),
  hour: $<HTMLInputElement>("in-hour"),
  min: $<HTMLInputElement>("in-min"),
};

function currentLocal(): JulianDate {
  return utDaysToLocal(state.ut, state.site);
}

function writeInputs() {
  const l = currentLocal();
  inputs.bc.value = String(1 - l.year);
  inputs.month.value = String(l.month);
  inputs.day.value = String(l.day);
  inputs.hour.value = String(l.hour);
  inputs.min.value = String(l.minute);
}

function readInputs() {
  const d: JulianDate = {
    year: 1 - Number(inputs.bc.value || 1),
    month: Math.min(12, Math.max(1, Number(inputs.month.value || 1))),
    day: Math.min(31, Math.max(1, Number(inputs.day.value || 1))),
    hour: Math.min(23, Math.max(0, Number(inputs.hour.value || 0))),
    minute: Math.min(59, Math.max(0, Number(inputs.min.value || 0))),
  };
  state.ut = localToUtDays(d, state.site);
  recompute();
  writeInputs();
}

function targetOf(t: PairTarget): Target {
  return t === "Regulus" ? { kind: "star", ...REGULUS } : { kind: "body", body: t };
}
function targetName(t: PairTarget) {
  return t === "Regulus" ? "레굴루스" : BODIES.find((b) => b.body === t)!.name;
}

function fmtSep(deg: number) {
  return deg < 1 ? `${(deg * 60).toFixed(1)}′` : `${deg.toFixed(2)}°`;
}

function updatePanel() {
  const l = currentLocal();
  const s = sunAlt();
  const phase = s > -0.83 ? "낮" : s > -6 ? "시민 박명" : s > -12 ? "항해 박명" : s > -18 ? "천문 박명" : "밤";
  const jd = state.ut + 2451545;
  $<HTMLDivElement>("status").innerHTML =
    `<b>${formatLocal(l)}</b> (${state.site.name} 지방시)<br>` +
    `율리우스일 ${jd.toFixed(4)} · ΔT ${(siderealInfo(state.ut).deltaTSeconds / 3600).toFixed(2)}시간<br>` +
    `태양 고도 ${s.toFixed(1)}° · ${phase}`;

  const rows = bodies
    .map(
      (b) =>
        `<tr><td>${b.name}</td><td>${CONSTELLATION_KO[b.con] ?? b.con}</td><td>${b.alt.toFixed(1)}°</td><td>${b.az.toFixed(0)}°</td>` +
        `<td>${b.mag.toFixed(1)}</td><td>${raStr(b.raOfDate)} ${b.decOfDate >= 0 ? "+" : ""}${b.decOfDate.toFixed(1)}°</td></tr>`,
    )
    .join("");
  $<HTMLTableElement>("bodies").innerHTML =
    `<tr><th></th><th>별자리</th><th>고도</th><th>방위</th><th>등급</th><th>적경·적위(당일)</th></tr>` + rows;

  const c = state.candidate;
  const m = $<HTMLParagraphElement>("detail-measure");
  if (c?.pair) {
    const [ta, tb] = c.pair;
    const va = ta === "Regulus" ? starVectorOfDate(REGULUS.ra, REGULUS.dec, REGULUS.pmra, REGULUS.pmdec, state.ut) : bodies.find((b) => b.body === ta)!.vec;
    const vb = tb === "Regulus" ? starVectorOfDate(REGULUS.ra, REGULUS.dec, REGULUS.pmra, REGULUS.pmdec, state.ut) : bodies.find((b) => b.body === tb)!.vec;
    const live = A.AngleBetween(va, vb);
    m.innerHTML = `지금 ${targetName(ta)}–${targetName(tb)} 간격(관측지 기준): ${fmtSep(live)}<br>${pairSummary}`;
  } else m.textContent = "";
}

function raStr(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${hh}h${String(mm).padStart(2, "0")}m`;
}

let pairSummary = "";
function computePairSummary(c: Candidate) {
  pairSummary = "";
  if (!c.pair) return;
  const base = localToUtDays(c.date, SITES[0]);
  const a = targetOf(c.pair[0]);
  const b = targetOf(c.pair[1]);
  const isLonConj = c.id.startsWith("js") || c.id.startsWith("reg");
  if (isLonConj) {
    const t = findLongitudeConjunctions(a, b, base - 20, base + 20, 1)[0];
    if (t !== undefined) {
      const l = utDaysToLocal(t, SITES[0]);
      pairSummary = `계산된 황경 합: ${formatLocal(l)} (예루살렘 지방시)`;
    }
  } else {
    const best = findApproaches(a, b, base - 5, base + 5, 0.25).sort((x, y) => x.sepDeg - y.sepDeg)[0];
    if (best) {
      const l = utDaysToLocal(best.ut, SITES[0]);
      pairSummary = `계산된 최근접(지심): ${formatLocal(l)}, ${fmtSep(best.sepDeg)}`;
    }
  }
}

function selectCandidate(c: Candidate) {
  state.candidate = c;
  state.cam = { ...c.view };
  toggles.daylight.checked = c.daylight ?? true;
  state.ut = localToUtDays(c.date, state.site);
  computePairSummary(c);
  buildTrails();
  $<HTMLElement>("detail").hidden = false;
  $<HTMLElement>("detail-title").textContent = c.title;
  $<HTMLElement>("detail-text").textContent = c.text;
  $<HTMLElement>("detail-ref").textContent = c.reference;
  document.querySelectorAll<HTMLButtonElement>("#candidates button").forEach((b) => b.classList.toggle("active", b.dataset.id === c.id));
  history.replaceState(null, "", `#${c.id}`);
  writeInputs();
  recompute();
}

function renderCandidates() {
  const root = $<HTMLDivElement>("candidates");
  let group = "";
  for (const c of CANDIDATES) {
    if (c.group !== group) {
      group = c.group;
      const g = document.createElement("div");
      g.className = "group";
      g.textContent = group;
      root.append(g);
    }
    const btn = document.createElement("button");
    btn.textContent = c.title;
    btn.dataset.id = c.id;
    btn.onclick = () => selectCandidate(c);
    root.append(btn);
  }
}

// ---------- time stepping ----------
function parseStep(s: string): { minutes?: number; days?: number } {
  const n = parseFloat(s);
  return s.endsWith("d") ? { days: n } : { minutes: n };
}

function step(s: string) {
  const { minutes, days } = parseStep(s);
  if (days && Math.abs(days) === 30) {
    // calendar month step in the Julian calendar, keeping the clock time
    const l = currentLocal();
    let month = l.month + Math.sign(days);
    let year = l.year;
    if (month > 12) { month = 1; year++; }
    if (month < 1) { month = 12; year--; }
    const leap = ((year % 4) + 4) % 4 === 0;
    const len = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
    state.ut = localToUtDays({ ...l, year, month, day: Math.min(l.day, len) }, state.site);
  } else state.ut += days ?? (minutes ?? 0) / 1440;
  writeInputs();
  recompute();
}

document.querySelectorAll<HTMLButtonElement>("[data-step]").forEach((b) => (b.onclick = () => step(b.dataset.step!)));
Object.values(inputs).forEach((i) => i.addEventListener("change", readInputs));
Object.values(toggles).forEach((t) => t.addEventListener("change", draw));

const playBtn = $<HTMLButtonElement>("play");
const speed = $<HTMLSelectElement>("speed");
let lastTick = 0;
function tick(now: number) {
  if (!state.playing) return;
  if (now - lastTick > 80) {
    lastTick = now;
    step(speed.value);
  }
  requestAnimationFrame(tick);
}
playBtn.onclick = () => {
  state.playing = !state.playing;
  playBtn.textContent = state.playing ? "❚❚ 정지" : "▶ 재생";
  if (state.playing) requestAnimationFrame(tick);
};

const siteSel = $<HTMLSelectElement>("site");
siteSel.innerHTML = SITES.map((s) => `<option value="${s.id}">${s.name} (${s.latitude.toFixed(2)}°N, ${s.longitude.toFixed(2)}°E)</option>`).join("");
siteSel.onchange = () => {
  const l = currentLocal();
  state.site = SITES.find((s) => s.id === siteSel.value)!;
  state.ut = localToUtDays(l, state.site);
  recompute();
};

// ---------- pointer ----------
let drag: { x: number; y: number; az: number; alt: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY, az: state.cam.az, alt: state.cam.alt };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add("dragging");
});
canvas.addEventListener("pointerup", () => {
  drag = null;
  canvas.classList.remove("dragging");
});
canvas.addEventListener("pointermove", (e) => {
  const tip = $<HTMLDivElement>("tooltip");
  if (drag) {
    const k = state.cam.fov / W;
    state.cam.az = (((drag.az - (e.clientX - drag.x) * k) % 360) + 360) % 360;
    state.cam.alt = Math.max(-30, Math.min(90, drag.alt + (e.clientY - drag.y) * k));
    tip.hidden = true;
    draw();
    return;
  }
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  let best: Hit | null = null;
  let bd = 10;
  for (const h of hits) {
    const dd = Math.hypot(h.x - x, h.y - y);
    if (dd < bd) { bd = dd; best = h; }
  }
  if (best) {
    tip.hidden = false;
    tip.innerHTML = best.label();
    tip.style.left = `${x + 14}px`;
    tip.style.top = `${y + 10}px`;
  } else tip.hidden = true;
});
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    state.cam.fov = Math.max(5, Math.min(180, state.cam.fov * Math.exp(e.deltaY * 0.001)));
    draw();
  },
  { passive: false },
);

// ---------- start ----------
renderCandidates();
window.addEventListener("resize", resize);
const initial = CANDIDATES.find((c) => `#${c.id}` === location.hash) ?? CANDIDATES.find((c) => c.id === "jv-2")!;
resize();
selectCandidate(initial);
window.addEventListener("hashchange", () => {
  const c = CANDIDATES.find((x) => `#${x.id}` === location.hash);
  if (c && c !== state.candidate) selectCandidate(c);
});

// exposed for runtime checks
(window as unknown as { sky: unknown }).sky = {
  state,
  bodies: () => bodies.map((b) => ({ name: b.name, con: b.con, alt: +b.alt.toFixed(2), az: +b.az.toFixed(2), mag: +b.mag.toFixed(2) })),
  select: (id: string) => selectCandidate(CANDIDATES.find((c) => c.id === id)!),
};
