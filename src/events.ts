import * as A from "astronomy-engine";
import { julianCalendarToJD, type JulianDate } from "./astro";

export interface View {
  az: number;
  alt: number;
  fov: number;
}

export interface Candidate {
  id: string;
  group: string;
  title: string;
  /** Local mean time at Jerusalem (proleptic Julian calendar, astronomical year). */
  date: JulianDate;
  view: View;
  /** Bodies whose separation is shown for this candidate. */
  pair?: [PairTarget, PairTarget];
  /** Draws the path of these bodies over [from, to] (days relative to the preset date). */
  trail?: { bodies: A.Body[]; fromDays: number; toDays: number };
  daylight?: boolean;
  text: string;
  /** What the literature reports, used to check the rendered sky. */
  reference: string;
}

export type PairTarget = A.Body | "Regulus";

export const REGULUS = { ra: 152.09298, dec: 11.96721, pmra: -249.4, pmdec: 4.91 };

/** Guest stars from Chinese records, drawn as fixed markers (positions and dates are approximate). */
export interface GuestStar {
  id: string;
  name: string;
  kind: "comet" | "nova";
  raJ2000: number; // degrees
  decJ2000: number;
  fromUt: number; // inclusive window, UT days since J2000
  toUt: number;
  note: string;
}

const d = (year: number, month: number, day: number, hour: number, minute = 0): JulianDate => ({
  year,
  month,
  day,
  hour,
  minute,
});

// Astronomical years: 7 BC = -6, 6 BC = -5, 5 BC = -4, 4 BC = -3, 3 BC = -2, 2 BC = -1.
export const CANDIDATES: Candidate[] = [
  {
    id: "js-1",
    group: "기원전 7년 목성–토성 세 번의 합",
    title: "① 5월 28일 새벽, 물고기자리",
    date: d(-6, 5, 29, 3, 30),
    view: { az: 110, alt: 22, fov: 70 },
    pair: [A.Body.Jupiter, A.Body.Saturn],
    trail: { bodies: [A.Body.Jupiter, A.Body.Saturn], fromDays: -60, toDays: 250 },
    text:
      "목성과 토성이 물고기자리에서 같은 황경에 선 첫 번째 합입니다. 동트기 전 동쪽 하늘에 두 행성이 약 1° 간격으로 떠오릅니다. " +
      "케플러가 1603년 같은 현상을 보고 베들레헴의 별과 연결 지은 뒤로 가장 유명한 후보가 됐습니다.",
    reference: "문헌: 기원전 7년 5월 27–29일 첫 합, 간격 약 1° (Hughes 1979, Molnar 1999).",
  },
  {
    id: "js-2",
    group: "기원전 7년 목성–토성 세 번의 합",
    title: "② 10월 2일 자정, 충 부근",
    date: d(-6, 10, 3, 0, 0),
    view: { az: 205, alt: 42, fov: 70 },
    pair: [A.Body.Jupiter, A.Body.Saturn],
    trail: { bodies: [A.Body.Jupiter, A.Body.Saturn], fromDays: -130, toDays: 120 },
    text:
      "두 행성이 역행하는 도중 두 번째로 만납니다. 9월 중순 충을 지난 직후라 밤새 보이고, 자정 무렵 남쪽 하늘 높이 떠 있습니다. " +
      "궤적을 켜 두면 둘이 함께 고리를 그리며 거꾸로 움직이는 모습이 보입니다.",
    reference: "문헌: 기원전 7년 9월 29일–10월 1일 무렵 두 번째 합.",
  },
  {
    id: "js-3",
    group: "기원전 7년 목성–토성 세 번의 합",
    title: "③ 12월 4일 저녁, 남쪽 하늘",
    date: d(-6, 12, 4, 18, 30),
    view: { az: 180, alt: 45, fov: 70 },
    pair: [A.Body.Jupiter, A.Body.Saturn],
    trail: { bodies: [A.Body.Jupiter, A.Body.Saturn], fromDays: -190, toDays: 60 },
    text:
      "순행으로 돌아온 두 행성의 세 번째 합입니다. 해가 진 뒤 남쪽 하늘 높이(고도 약 50°) 떠 있습니다. " +
      "동방박사가 예루살렘에서 베들레헴으로 향할 때(남쪽) 별이 앞서갔다는 해석과 자주 연결됩니다.",
    reference: "문헌: 기원전 7년 12월 4–5일 무렵 세 번째 합.",
  },
  {
    id: "massing",
    group: "기원전 6년",
    title: "2월 하순 저녁, 목성·토성·화성 집결",
    date: d(-5, 2, 25, 18, 45),
    view: { az: 258, alt: 12, fov: 60 },
    trail: { bodies: [A.Body.Mars], fromDays: -40, toDays: 30 },
    text:
      "세 번의 합을 마친 목성과 토성 곁으로 화성이 다가와, 해 진 뒤 서쪽 물고기자리 부근에 세 행성이 모입니다.",
    reference: "문헌: 기원전 6년 2월 말–3월 초 세 행성이 약 8° 안에 모임 (Hughes 1979).",
  },
  {
    id: "occultation",
    group: "기원전 6년",
    title: "4월 17일, 양자리에서 달이 목성을 가림",
    date: d(-5, 4, 17, 11, 20),
    view: { az: 183, alt: 60, fov: 8 },
    pair: [A.Body.Moon, A.Body.Jupiter],
    daylight: false,
    text:
      "몰나르는 로마 시대 동전에 새겨진 양자리를 근거로, 목성이 양자리에서 아침 하늘로 막 떠오르던 때 달이 목성을 가린 일을 후보로 들었습니다. " +
      "엄폐는 한낮 남쪽 하늘 높이에서 일어났고, 예루살렘에서는 목성이 달 가장자리를 스치는 정도라 예루살렘에서 맨눈으로는 보이지 않았습니다. 이 프리셋은 낮 하늘 밝기를 끄고 보여 줍니다.",
    reference: "문헌: 기원전 6년 4월 17일 한낮, 지심 기준 달–목성 근접 (Molnar 1999).",
  },
  {
    id: "comet-5bc",
    group: "기원전 5–4년 중국 기록의 객성",
    title: "기원전 5년 봄, 견우 수의 혜성",
    date: d(-4, 3, 25, 4, 45),
    view: { az: 125, alt: 20, fov: 80 },
    text:
      "『한서』 천문지는 한 애제 건평 2년 2월(기원전 5년 3월 무렵)에 '견우(牽牛) 부근에 혜성(彗星)이 나타나 70여 일 보였다'고 기록합니다. " +
      "견우 수의 기준성은 염소자리 β입니다. 기록에 궤도가 없으므로 이 앱은 그 부근에 고정된 표시로만 그리고, 꼬리는 태양 반대쪽으로 그립니다. " +
      "새벽 동남쪽 하늘에 뜹니다.",
    reference: "문헌: 『한서』 천문지, 건평 2년 2월 (Humphreys 1991: 기원전 5년 3월 9일–4월 6일 사이 출현).",
  },
  {
    id: "jv-1",
    group: "기원전 3–2년 목성의 해",
    title: "기원전 3년 8월 12일 새벽, 목성–금성",
    date: d(-2, 8, 12, 4, 50),
    view: { az: 80, alt: 10, fov: 50 },
    pair: [A.Body.Jupiter, A.Body.Venus],
    text:
      "동트기 전 동쪽 하늘에서 금성과 목성이 아주 가까이 붙습니다. 마틴(E. L. Martin)은 이것을 박사들이 출발한 계기로 봅니다.",
    reference: "문헌: 기원전 3년 8월 12일 새벽, 간격 약 4′ (Martin 1991, Sinnott 1986).",
  },
  {
    id: "reg-1",
    group: "기원전 3–2년 목성의 해",
    title: "① 기원전 3년 9월 14일, 목성–레굴루스",
    date: d(-2, 9, 14, 4, 45),
    view: { az: 85, alt: 30, fov: 35 },
    pair: [A.Body.Jupiter, "Regulus"],
    trail: { bodies: [A.Body.Jupiter], fromDays: -30, toDays: 290 },
    text:
      "'왕의 별' 레굴루스와 '왕의 행성' 목성이 처음 만납니다. 목성은 이후 역행해 레굴루스를 다시 지나쳤다가, 순행으로 바뀌며 세 번째로 지나갑니다. " +
      "궤적을 켜면 레굴루스를 감싸는 고리 모양이 보입니다.",
    reference: "문헌: 기원전 3년 9월 14일 첫 합.",
  },
  {
    id: "reg-2",
    group: "기원전 3–2년 목성의 해",
    title: "② 기원전 2년 2월 17일, 역행 중 두 번째",
    date: d(-1, 2, 17, 23, 30),
    view: { az: 228, alt: 70, fov: 35 },
    pair: [A.Body.Jupiter, "Regulus"],
    trail: { bodies: [A.Body.Jupiter], fromDays: -186, toDays: 110 },
    text: "충 무렵 역행하던 목성이 레굴루스를 다시 지납니다. 한밤중 남쪽 하늘 높이 보입니다.",
    reference: "문헌: 기원전 2년 2월 17일 두 번째 합.",
  },
  {
    id: "reg-3",
    group: "기원전 3–2년 목성의 해",
    title: "③ 기원전 2년 5월 8일, 순행 중 세 번째",
    date: d(-1, 5, 8, 20, 30),
    view: { az: 267, alt: 45, fov: 35 },
    pair: [A.Body.Jupiter, "Regulus"],
    trail: { bodies: [A.Body.Jupiter], fromDays: -236, toDays: 60 },
    text: "순행으로 돌아선 목성이 레굴루스를 세 번째로 지납니다. 저녁 서쪽 하늘에 보입니다.",
    reference: "문헌: 기원전 2년 5월 8일 세 번째 합.",
  },
  {
    id: "jv-2",
    group: "기원전 3–2년 목성의 해",
    title: "기원전 2년 6월 17일 저녁, 목성–금성 대근접",
    date: d(-1, 6, 17, 20, 20),
    view: { az: 281, alt: 18, fov: 30 },
    pair: [A.Body.Jupiter, A.Body.Venus],
    text:
      "해 진 뒤 서쪽 낮은 하늘, 사자자리 레굴루스 곁에서 금성과 목성이 맨눈으로는 하나로 보일 만큼 가까워집니다. " +
      "가장 밝은 두 행성이 겹쳐 하나의 아주 밝은 '별'이 된 순간이라 베들레헴의 별 후보로 꼽힙니다.",
    reference: "문헌: 기원전 2년 6월 17일 저녁, 간격 1′ 미만 (Sinnott 1968/1986, Martin 1991).",
  },
  {
    id: "stationary",
    group: "기원전 3–2년 목성의 해",
    title: "기원전 2년 12월 25일 새벽, 처녀자리에서 멈춘 목성",
    date: d(-1, 12, 25, 5, 30),
    view: { az: 200, alt: 50, fov: 70 },
    trail: { bodies: [A.Body.Jupiter], fromDays: -60, toDays: 60 },
    text:
      "마틴은 마태복음의 '그 별이 아기 있는 곳 위에 멈추었다'를, 목성이 처녀자리에서 역행을 시작하며 멈춘(유) 현상으로 해석했습니다. " +
      "예루살렘에서 남쪽(베들레헴 방향)을 보는 새벽 하늘입니다. 궤적에서 목성이 방향을 바꾸는 지점을 볼 수 있습니다.",
    reference: "문헌: 기원전 2년 12월 25일 무렵 목성 유(留), 처녀자리 (Martin 1991).",
  },
];

const utOf = (y: number, m: number, day: number) => julianCalendarToJD(y, m, day) - 2451545;

export const GUEST_STARS: GuestStar[] = [
  {
    id: "comet-5bc",
    name: "기원전 5년 혜성(근사 위치)",
    kind: "comet",
    raJ2000: 308.0, // east of beta Capricorni (Qianniu lodge)
    decJ2000: -12.5,
    fromUt: utOf(-4, 3, 9),
    toUt: utOf(-4, 5, 20),
    note: "『한서』 건평 2년 2월, 견우 수에 혜성 70여 일",
  },
  {
    id: "nova-4bc",
    name: "기원전 4년 객성(근사 위치)",
    kind: "nova",
    raJ2000: 297.7, // near Altair (Hegu)
    decJ2000: 10.5,
    fromUt: utOf(-3, 4, 1),
    toUt: utOf(-3, 5, 1),
    note: "『한서』 건평 3년 3월, 하고(알타이르 부근)에 패성(孛星)",
  },
];
