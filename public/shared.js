// 화면(app.js)과 서버(lib/store.js)가 함께 쓰는 냉장고 구조, 기본 기한, 날짜 계산.

export const ZONES = {
  fridge: '냉장실',
  freezer: '냉동실',
  kimchi: '김치냉장고',
};

// 삼성 RF60DB9K41AP: 냉장실 12칸, 냉동실(왼쪽 아래) 3칸, 김치냉장고(오른쪽 아래) 3칸.
// id는 저장된 재료가 가리키므로 바꾸지 않는다. 이름은 앱에서 바꿀 수 있다.
export const SLOTS = [
  { id: 'fridge-shelf-1', zone: 'fridge', name: '선반 1' },
  { id: 'fridge-shelf-2', zone: 'fridge', name: '선반 2' },
  { id: 'fridge-shelf-3', zone: 'fridge', name: '선반 3' },
  { id: 'fridge-shelf-4', zone: 'fridge', name: '선반 4' },
  { id: 'fridge-box-1', zone: 'fridge', name: '박스 1' },
  { id: 'fridge-box-2', zone: 'fridge', name: '박스 2' },
  { id: 'fridge-left-1', zone: 'fridge', name: '왼쪽 문 위 칸' },
  { id: 'fridge-left-2', zone: 'fridge', name: '왼쪽 문 가운데 칸' },
  { id: 'fridge-left-3', zone: 'fridge', name: '왼쪽 문 아래 칸' },
  { id: 'fridge-right-1', zone: 'fridge', name: '오른쪽 문 위 칸' },
  { id: 'fridge-right-2', zone: 'fridge', name: '오른쪽 문 가운데 칸' },
  { id: 'fridge-right-3', zone: 'fridge', name: '오른쪽 문 아래 칸' },
  { id: 'freezer-shelf-1', zone: 'freezer', name: '선반 1' },
  { id: 'freezer-shelf-2', zone: 'freezer', name: '선반 2' },
  { id: 'freezer-box-1', zone: 'freezer', name: '박스' },
  { id: 'kimchi-shelf-1', zone: 'kimchi', name: '선반 1' },
  { id: 'kimchi-shelf-2', zone: 'kimchi', name: '선반 2' },
  { id: 'kimchi-box-1', zone: 'kimchi', name: '박스' },
];

export const DEFAULT_SOON_DAYS = 3;

export const SOURCES = {
  FS: { name: 'FoodSafety.gov', url: 'https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts' },
  CL: { name: '클렘슨대', url: 'https://hgic.clemson.edu/factsheet/food-storage-refrigerator/' },
  OH: { name: '오하이오주립대', url: 'https://ohioline.osu.edu/factsheet/HYG-5403' },
  CO: { name: '콜로라도주립대', url: 'https://extension.colostate.edu/resource/food-storage-for-safety-and-quality' },
};

// 처음 한 번만 데이터베이스에 넣는 기본값. 자료에 범위가 있으면 짧은 쪽을 쓴다.
// [id, 묶음, 이름, 냉장 일수, 냉동 일수, 자료에 적힌 기간, 자료]
const D = (n) => n * 30;
export const DEFAULT_KINDS = [
  ['banchan', '집에서 만든 것', '집 반찬', null, null, '', ''],
  ['kimchi', '집에서 만든 것', '김치', null, null, '', ''],
  ['leftover', '집에서 만든 것', '남은 음식·국·찌개', 3, D(2), '냉장 3~4일, 냉동 2~3개월', 'FS'],
  ['beefpork', '고기·생선', '소고기·돼지고기', 3, D(4), '냉장 3~5일, 냉동 4~12개월', 'FS'],
  ['ground', '고기·생선', '다진 고기', 1, D(3), '냉장 1~2일, 냉동 3~4개월', 'FS'],
  ['poultry', '고기·생선', '닭고기', 1, D(9), '냉장 1~2일, 냉동 9개월', 'FS'],
  ['fish', '고기·생선', '생선', 1, D(2), '냉장 1~3일, 냉동 2~3개월', 'FS'],
  ['shrimp', '고기·생선', '새우', 3, D(6), '냉장 3~5일, 냉동 6~18개월', 'FS'],
  ['squid', '고기·생선', '오징어', 1, D(6), '냉장 1~3일, 냉동 6~18개월', 'FS'],
  ['clam', '고기·생선', '조개류', 5, null, '살아 있는 것 냉장 5~10일', 'FS'],
  ['ham', '고기·생선', '햄·소시지 (뜯은 것)', 3, D(1), '냉장 3~7일, 냉동 1~2개월', 'FS'],
  ['bacon', '고기·생선', '베이컨', 7, D(1), '냉장 1주, 냉동 1개월', 'FS'],
  ['egg', '달걀·유제품·두부', '달걀', 21, null, '냉장 3~5주, 껍데기째 얼리지 않기', 'FS'],
  ['milk', '달걀·유제품·두부', '우유', 5, null, '냉장 5~7일', 'CL'],
  ['yogurt', '달걀·유제품·두부', '요거트', 7, null, '냉장 7~10일', 'OH'],
  ['cheese', '달걀·유제품·두부', '치즈 (뜯은 것)', 14, null, '냉장 2~4주', 'OH'],
  ['butter', '달걀·유제품·두부', '버터', 14, D(9), '냉장 2주, 냉동 9개월', 'CL'],
  ['tofu', '달걀·유제품·두부', '두부', 7, D(5), '냉장 1주, 냉동 5개월', 'CO'],
  ['lettuce', '채소', '상추·샐러드 채소', 7, null, '냉장 1주', 'CL'],
  ['spinach', '채소', '시금치·케일', 7, D(8), '냉장 1~2주, 냉동 8~12개월', 'CL'],
  ['cabbage', '채소', '양배추', 7, D(8), '냉장 1주, 냉동 8~12개월', 'CL'],
  ['greenonion', '채소', '파', 3, null, '냉장 3~5일', 'CL'],
  ['onion', '채소', '양파', 7, D(3), '냉장 1~2주, 냉동 3~6개월', 'CO'],
  ['carrot', '채소', '당근', 14, D(8), '냉장 2주, 냉동 8~12개월', 'CL'],
  ['cucumber', '채소', '오이', 7, null, '냉장 1주', 'CO'],
  ['squash', '채소', '애호박', 3, D(8), '냉장 3~5일, 냉동 8~12개월', 'CL'],
  ['pepper', '채소', '고추·파프리카', 7, D(8), '냉장 1주, 냉동 8~12개월', 'CL'],
  ['broccoli', '채소', '브로콜리', 3, D(8), '냉장 3~5일, 냉동 8~12개월', 'CL'],
  ['mushroom', '채소', '버섯', 2, D(8), '냉장 2~7일, 냉동 8~12개월', 'CL'],
  ['tomato', '채소', '토마토', 7, D(8), '냉장 1주, 냉동 8~12개월', 'CL'],
  ['apple', '과일', '사과', 30, D(8), '냉장 1개월, 냉동 8~12개월', 'CL'],
  ['pear', '과일', '배·복숭아', 3, D(8), '냉장 3~5일, 냉동 8~12개월', 'CL'],
  ['citrus', '과일', '귤·오렌지·레몬', 14, D(4), '냉장 2주, 냉동 4~6개월', 'CL'],
  ['berry', '과일', '딸기·블루베리', 2, D(8), '냉장 2~3일, 냉동 8~12개월', 'CL'],
  ['grape', '과일', '포도', 3, D(8), '냉장 3~5일, 냉동 8~12개월', 'CL'],
  ['melon', '과일', '수박·멜론', 7, D(8), '냉장 1주, 냉동 8~12개월', 'CL'],
].map(([id, grp, name, fridge, freezer, guide, source], sort) => (
  { id, grp, name, fridge, freezer, kimchi: null, guide, source, sort }
));

// 이름에 들어 있으면 종류를 미리 골라 준다. 조리한 음식 낱말을 먼저 본다.
const COOKED = [
  ['leftover', ['찌개', '전골', '국밥', '미역국', '된장국', '뭇국', '북엇국', '콩나물국', '카레', '수프', '볶음밥', '남은']],
  ['kimchi', ['김치', '깍두기', '동치미', '겉절이', '파김치', '섞박지']],
  ['banchan', ['반찬', '조림', '무침', '볶음', '나물', '장아찌', '장조림', '멸치', '진미채']],
];
const RAW = [
  ['ground', ['다진', '다짐육', '간 고기', '간고기']],
  ['ham', ['햄', '소시지', '비엔나', '스팸']],
  ['bacon', ['베이컨']],
  ['beefpork', ['소고기', '쇠고기', '한우', '돼지', '삼겹살', '목살', '등심', '안심', '갈비', '불고기', '차돌', '앞다리', '뒷다리', '사태', '양지', '스테이크']],
  ['poultry', ['닭']],
  ['shrimp', ['새우']],
  ['squid', ['오징어']],
  ['clam', ['조개', '바지락', '홍합', '모시조개']],
  ['fish', ['생선', '고등어', '갈치', '연어', '삼치', '조기', '굴비', '동태', '대구', '참치회', '가자미']],
  ['egg', ['달걀', '계란']],
  ['milk', ['우유']],
  ['yogurt', ['요거트', '요구르트', '요플레']],
  ['cheese', ['치즈']],
  ['butter', ['버터']],
  ['tofu', ['두부']],
  ['lettuce', ['상추', '샐러드', '양상추', '로메인', '깻잎']],
  ['spinach', ['시금치', '케일']],
  ['cabbage', ['양배추']],
  ['onion', ['양파']],
  ['greenonion', ['대파', '쪽파', '실파']],
  ['carrot', ['당근']],
  ['cucumber', ['오이']],
  ['squash', ['애호박', '주키니']],
  ['pepper', ['고추', '파프리카', '피망']],
  ['broccoli', ['브로콜리']],
  ['mushroom', ['버섯', '팽이', '새송이', '표고']],
  ['tomato', ['토마토']],
  ['apple', ['사과']],
  ['pear', ['복숭아']],
  ['citrus', ['귤', '오렌지', '레몬', '한라봉', '자몽']],
  ['berry', ['딸기', '블루베리', '체리']],
  ['grape', ['포도', '샤인머스캣']],
  ['melon', ['수박', '멜론', '참외']],
];

export function guessKind(name, kinds) {
  const text = name.trim();
  if (!text) return null;
  const has = (id) => kinds.some((k) => k.id === id);
  const own = kinds.find((k) => k.name === text);
  if (own) return own.id;
  for (const [id, words] of [...COOKED, ...RAW]) {
    if (has(id) && words.some((w) => text.includes(w))) return id;
  }
  if (text === '파') return has('greenonion') ? 'greenonion' : null;
  if (text === '배') return has('pear') ? 'pear' : null;
  return null;
}

export const slotZone = (slotId) => SLOTS.find((s) => s.id === slotId)?.zone ?? null;

// 날짜는 모두 'YYYY-MM-DD' 문자열로 다룬다.
export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === value && value >= '2000-01-01';
}
export function addDays(date, days) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}
export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}
export function localToday(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// 김치냉장고 일수를 비워 두면 냉장 일수를 따른다.
export function kindDays(kind, zone) {
  if (!kind) return null;
  if (zone === 'kimchi') return kind.kimchi ?? kind.fridge ?? null;
  return kind[zone] ?? null;
}

// 직접 적은 날짜가 있으면 그 날짜, 없으면 기준일 + 종류별 일수. 정할 수 없으면 null.
export function dueDate(item, kinds) {
  if (item.dueOn) return item.dueOn;
  const days = kindDays(kinds.find((k) => k.id === item.kindId), slotZone(item.slot));
  return days == null ? null : addDays(item.baseOn, days);
}

// 냉동실에 넣거나 꺼내면 그날부터 기한을 다시 센다. 냉장실과 김치냉장고 사이는 그대로 둔다.
export function nextBase(before, after, today) {
  if (!before) return after.putOn;
  const froze = slotZone(before.slot) === 'freezer';
  const freezes = slotZone(after.slot) === 'freezer';
  if (froze !== freezes) return today;
  return before.baseOn === before.putOn ? after.putOn : before.baseOn;
}

export function status(due, today, soonDays) {
  if (!due) return 'none';
  const left = daysBetween(today, due);
  if (left < 0) return 'over';
  return left <= soonDays ? 'soon' : 'ok';
}
