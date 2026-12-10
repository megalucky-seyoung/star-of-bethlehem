/** Korean names of the 88 IAU constellations, keyed by abbreviation. */
export const CONSTELLATION_KO: Record<string, string> = {
  And: "안드로메다자리", Ant: "공기펌프자리", Aps: "극락조자리", Aqr: "물병자리", Aql: "독수리자리",
  Ara: "제단자리", Ari: "양자리", Aur: "마차부자리", Boo: "목동자리", Cae: "조각칼자리",
  Cam: "기린자리", Cnc: "게자리", CVn: "사냥개자리", CMa: "큰개자리", CMi: "작은개자리",
  Cap: "염소자리", Car: "용골자리", Cas: "카시오페이아자리", Cen: "켄타우루스자리", Cep: "케페우스자리",
  Cet: "고래자리", Cha: "카멜레온자리", Cir: "컴퍼스자리", Col: "비둘기자리", Com: "머리털자리",
  CrA: "남쪽왕관자리", CrB: "북쪽왕관자리", Crv: "까마귀자리", Crt: "컵자리", Cru: "남십자자리",
  Cyg: "백조자리", Del: "돌고래자리", Dor: "황새치자리", Dra: "용자리", Equ: "조랑말자리",
  Eri: "에리다누스자리", For: "화로자리", Gem: "쌍둥이자리", Gru: "두루미자리", Her: "헤르쿨레스자리",
  Hor: "시계자리", Hya: "바다뱀자리", Hyi: "물뱀자리", Ind: "인디언자리", Lac: "도마뱀자리",
  Leo: "사자자리", LMi: "작은사자자리", Lep: "토끼자리", Lib: "천칭자리", Lup: "이리자리",
  Lyn: "살쾡이자리", Lyr: "거문고자리", Men: "테이블산자리", Mic: "현미경자리", Mon: "외뿔소자리",
  Mus: "파리자리", Nor: "직각자자리", Oct: "팔분의자리", Oph: "뱀주인자리", Ori: "오리온자리",
  Pav: "공작자리", Peg: "페가수스자리", Per: "페르세우스자리", Phe: "봉황새자리", Pic: "화가자리",
  Psc: "물고기자리", PsA: "남쪽물고기자리", Pup: "고물자리", Pyx: "나침반자리", Ret: "그물자리",
  Sge: "화살자리", Sgr: "궁수자리", Sco: "전갈자리", Scl: "조각가자리", Sct: "방패자리",
  Ser: "뱀자리", Sex: "육분의자리", Tau: "황소자리", Tel: "망원경자리", Tri: "삼각형자리",
  TrA: "남쪽삼각형자리", Tuc: "큰부리새자리", UMa: "큰곰자리", UMi: "작은곰자리", Vel: "돛자리",
  Vir: "처녀자리", Vol: "날치자리", Vul: "작은여우자리",
};

/** Korean names for notable stars (HYG proper names → Korean). Stars not listed keep their English name. */
export const STAR_KO: Record<string, string> = {
  Sirius: "시리우스", Canopus: "카노푸스", Arcturus: "아르크투루스", "Rigil Kentaurus": "리길 켄타우루스",
  Vega: "베가", Capella: "카펠라", Rigel: "리겔", Procyon: "프로키온", Achernar: "아케르나르",
  Betelgeuse: "베텔게우스", Hadar: "하다르", Altair: "알타이르", Acrux: "아크룩스", Aldebaran: "알데바란",
  Antares: "안타레스", Spica: "스피카", Pollux: "폴룩스", Fomalhaut: "포말하우트", Deneb: "데네브",
  Mimosa: "미모사", Regulus: "레굴루스", Adhara: "아다라", Castor: "카스토르", Shaula: "샤울라",
  Gacrux: "가크룩스", Bellatrix: "벨라트릭스", Elnath: "엘나스", Miaplacidus: "미아플라키두스",
  Alnilam: "알닐람", Alnair: "알나이르", Alnitak: "알니탁", Alioth: "알리오스", Dubhe: "두베",
  Mirfak: "미르파크", Wezen: "웨젠", Sargas: "사르가스", "Kaus Australis": "카우스 아우스트랄리스",
  Avior: "아비오르", Alkaid: "알카이드", Menkalinan: "멘칼리난", Atria: "아트리아", Alhena: "알헤나",
  Peacock: "피콕", Alsephina: "알세피나", Mirzam: "미르잠", Alphard: "알파르드", Polaris: "폴라리스",
  Hamal: "하말", Algieba: "알기에바", Diphda: "디프다", Nunki: "눈키", Menkent: "멘켄트",
  Mirach: "미라크", Alpheratz: "알페라츠", Rasalhague: "라스알하게", Kochab: "코카브", Saiph: "사이프",
  Denebola: "데네볼라", Algol: "알골", Tiaki: "티아키", Muhlifain: "무리파인", Aspidiske: "아스피디스케",
  Suhail: "수하일", Alphecca: "알페카", Mintaka: "민타카", Sadr: "사드르", Eltanin: "엘타닌",
  Schedar: "셰다르", Naos: "나오스", Almach: "알마크", Caph: "카프", Izar: "이자르",
  Dschubba: "주바", Larawag: "라라와그", Merak: "메라크", Ankaa: "앙카", Girtab: "기르타브",
  Enif: "에니프", Scheat: "셰아트", Sabik: "사비크", Phecda: "페크다", Aludra: "알루드라",
  Markeb: "마르케브", Navi: "나비", Markab: "마르카브", Aljanah: "알자나", Acrab: "아크라브",
  Zosma: "조스마", Chertan: "케르탄", Zubeneschamali: "주베네샤말리", Zubenelgenubi: "주베넬게누비",
  Unukalhai: "우누크알하이", Albireo: "알비레오", Alcyone: "알키오네", Mira: "미라", Menkar: "멘카르",
  Sheratan: "셰라탄", Mesarthim: "메사르팀", Alrescha: "알레샤", "Deneb Algedi": "데네브 알게디",
  Dabih: "다비", Algedi: "알게디", Sadalsuud: "사달수드", Sadalmelik: "사달멜리크", Vindemiatrix: "빈데미아트릭스",
  Porrima: "포리마", Auva: "아우바", Zaniah: "자니아", Heze: "헤제", Adhafera: "아다페라",
  Rasalas: "라스알라스", Subra: "수브라", Alterf: "알테르프", Tarazed: "타라제드", Alshain: "알샤인",
  Acubens: "아쿠벤스", Asellus_Australis: "아셀루스 아우스트랄리스",
};

/** Lunar lodges in Chinese records relevant to the 5 BC / 4 BC guest stars. */
export const LODGE_NOTE = {
  qianniu: "견우(牽牛) 수(宿): 염소자리 β(다비) 부근",
  hegu: "하고(河鼓): 독수리자리 알타이르 부근",
};
