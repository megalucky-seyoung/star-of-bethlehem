# 베들레헴의 별 하늘 시뮬레이터

기원전 7–1년 예루살렘·베들레헴의 하늘을 날짜와 시각별로 보여 주는 브라우저 앱입니다. 베들레헴의 별 후보로 거론되는 천문 현상을 프리셋으로 바로 볼 수 있습니다.

```
bun install
bun run dev      # http://localhost:5180
bun run test     # 달력 변환·후보 현상 날짜 검증
bun run scan     # 엔진이 계산한 후보 현상 날짜 출력
```

## 계산 방식

- 행성·달·태양: [astronomy-engine](https://github.com/cosinekitty/astronomy) (VSOP87, IAU 2006 세차, IAU 2000B 장동, 광행차, 대기 굴절). ΔT는 Espenak–Meeus 다항식(기원전 1년 무렵 약 2.9시간)입니다.
- 별: HYG v4.1 목록의 J2000 위치에 고유운동을 선형으로 더한 뒤 세차·장동을 적용합니다. 아르크투루스처럼 빠른 별은 2000년 동안 1° 가까이 움직입니다.
- 날짜는 율리우스력(소급 적용)이고 시각은 관측지의 지방 평균시입니다. 연도는 천문 연도로 계산합니다(기원전 1년 = 0년). 기원전 1세기 로마의 실제 윤년 운용은 불규칙했기 때문에, 당시 달력과 하루 이틀 어긋날 수 있습니다.
- 『한서』 천문지의 기원전 5년 혜성과 기원전 4년 객성은 궤도 기록이 없어 기록된 수(宿) 부근에 근사 위치로만 표시합니다.

## 데이터 출처

- 별 목록: [HYG Database v4.1](https://github.com/astronexus/HYG-Database) (CC BY-SA 4.0)
- 별자리 선: [Stellarium](https://github.com/Stellarium/stellarium) `skycultures/modern`
- `src/data/*.json`은 `node scripts/build-catalog.mjs <hygdata_v41.csv> <index.json>`으로 다시 만들 수 있습니다.
